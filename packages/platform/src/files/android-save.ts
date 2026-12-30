// Saving on Android: the reader chooses the place in a window of the system, and the file goes there piece by piece. The other
// half is android/app/src/main/java/com/hoglit/app/files/SavePlugin.kt.
import type { FilesPort, OutgoingFile } from "./port.ts";
import { translateAddress } from "./translate-address.ts";

/** How a page asks Kotlin to write: what Capacitor puts into it, as far as it is used here. */
export interface SaveBridge {
  /** One call, one answer. It rejects when Kotlin refuses. */
  readonly nativePromise: (
    plugin: "Save",
    method: "create" | "append" | "discard" | "share" | "sharePicture" | "translate",
    options: object,
  ) => Promise<unknown>;
}

/** What goes over the bridge at once: a book does not fit into one text. A multiple of three, or each piece would end in "=". */
const PIECE_BYTES = 3 * 256 * 1024;

/** Makes the `save` of the Android body. */
export function createAndroidSave(bridge: SaveBridge): FilesPort["save"] {
  return async ({ name, content }) => {
    let address: string | undefined;
    try {
      const options = { name, mediaType: content.type };
      // because both halves are ours and are released together
      const chosen = (await bridge.nativePromise("Save", "create", options)) as
        { readonly address?: string } | undefined;
      address = chosen?.address;
      if (address === undefined) return { ok: true, value: false };
      for (let from = 0; from < content.size; from += PIECE_BYTES) {
        const bytes = await toBase64(await readPiece(content, from));
        await bridge.nativePromise("Save", "append", { address, bytes });
      }
      return { ok: true, value: true };
    } catch (cause: unknown) {
      // Half a file looks like a whole one in the folder of the reader.
      if (address !== undefined) await discard(bridge, address);
      return { ok: false, error: { code: "FILE_NOT_SAVED", cause } };
    }
  };
}

/** Makes the `shareText` of the Android body. */
export function createAndroidShare(bridge: SaveBridge): NonNullable<FilesPort["shareText"]> {
  return async (text) => {
    await bridge.nativePromise("Save", "share", { text });
  };
}

/** Makes the `sharePicture` of the Android body. A picture of ours fits into one text. */
export function createAndroidSharePicture(
  bridge: SaveBridge,
): NonNullable<FilesPort["sharePicture"]> {
  return async ({ name, content }) => {
    const options = { name, mediaType: content.type, bytes: await toBase64(content) };
    await bridge.nativePromise("Save", "sharePicture", options);
  };
}

/** As many letters as the app of Google Translate takes at once. */
const MOST_LETTERS_IN_APP = 5000;

/**
 * Makes the `translateText` of the Android body. Kotlin asks the app of Google Translate first, which lays its window over the
 * book, and opens the address where the phone has no such app.
 */
export function createAndroidTranslate(
  bridge: SaveBridge,
): NonNullable<FilesPort["translateText"]> {
  return async (text, into) => {
    const words = Array.from(text.trim()).slice(0, MOST_LETTERS_IN_APP).join("");
    await bridge.nativePromise("Save", "translate", {
      text: words,
      address: translateAddress(text, into),
    });
  };
}

async function discard(bridge: SaveBridge, address: string): Promise<void> {
  try {
    await bridge.nativePromise("Save", "discard", { address });
  } catch (cause: unknown) {
    console.warn("Half a file is left where the reader wanted to save it:", cause);
  }
}

async function readPiece(content: OutgoingFile["content"], from: number): Promise<Blob> {
  const to = Math.min(from + PIECE_BYTES, content.size);
  if (content instanceof Blob) return content.slice(from, to);
  const piece = await content.read(from, to);
  if (!piece.ok) throw new Error("A piece of the file could not be read.", { cause: piece.error });
  return new Blob([piece.value]);
}

async function toBase64(piece: Blob): Promise<string> {
  const { promise, resolve, reject } = Promise.withResolvers<string>();
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    resolve(reader.result as string); // because `readAsDataURL` gives a text
  });
  reader.addEventListener("error", () => {
    reject(new Error("A piece of the file could not be read.", { cause: reader.error }));
  });
  reader.readAsDataURL(piece);
  const address = await promise;
  return address.slice(address.indexOf(",") + 1);
}
