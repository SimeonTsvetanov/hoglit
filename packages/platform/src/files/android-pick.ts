// Picking books on Android, in the file window of the phone. Its other half is
// android/app/src/main/java/com/hoglit/app/files/FilesPlugin.kt.
import type { BookFile } from "@app/core/contracts";
import { openWhole } from "./android-handed-over.ts";
import { readFrom } from "./file-at-place.ts";
import type { FilesPort, GivenFile } from "./port.ts";

/** How a page asks Kotlin for the file window: what Capacitor puts into it, as far as it is used here. */
export interface PickBridge {
  /** One call, one answer. It rejects when Kotlin refuses. */
  readonly nativePromise: (plugin: "Files", method: "pick", options: object) => Promise<unknown>;
}

/** What Kotlin says about one picked file. */
interface PickedFile {
  readonly name: string;
  /** Where the page can read it, an address of its own. */
  readonly address: string;
  /** 0 when the app that offers it does not tell. */
  readonly size: number;
  /** Whether it lies on the phone and the phone lets the app read it there from now on. Else only until the app ends. */
  readonly stays: boolean;
}

/**
 * Creates the `pick` of the Android app. Books are picked in the window of the phone: a file on the phone that we may read for
 * good stays where it lies, and every other one, such as one in a cloud, is fetched once and copied, as in a browser.
 * Everything else, such as a font, goes through the window of the page.
 *
 * @param pickInPage - The `pick` of a page, for what is no book.
 */
export function createAndroidPick(
  bridge: PickBridge,
  pickInPage: FilesPort["pick"],
): FilesPort["pick"] {
  let isOpen = false;
  return async (options) => {
    if (options.stay !== true) return pickInPage(options);
    if (isOpen) return []; // a double tap opens one window
    isOpen = true;
    try {
      // because both halves are ours and are released together
      const answer = (await bridge.nativePromise("Files", "pick", {})) as
        { readonly files?: readonly PickedFile[] } | undefined;
      const opened = await Promise.all((answer?.files ?? []).map(open));
      return opened.flatMap((file) => file ?? []);
    } finally {
      isOpen = false;
    }
  };
}

/** Opens one picked file. A file that cannot be read at all is left out, as one that was never picked. */
async function open({ name, address, size, stays }: PickedFile): Promise<GivenFile | undefined> {
  if (stays) return { name, ...readFrom({ address, size }) };
  // Without a place the import keeps the bytes inside the app.
  if (size > 0) return { name, size, read: fetchOnce({ name, address, size }) };
  const whole = await openWhole({ name, address });
  if ("read" in whole) return whole;
  console.warn(`The picked file "${name}" was not read:`, whole.error.cause);
  return undefined;
}

/**
 * Reads a file that is fetched whole with the first question, and only then: so the reader sees at once that the book is on
 * its way, and a cloud sends it one time, not again from its beginning for every part.
 */
function fetchOnce({ name, address, size }: Omit<PickedFile, "stays">): BookFile["read"] {
  let fetched: ReturnType<typeof openWhole> | undefined;
  return async (from, to) => {
    const whole = await (fetched ??= openWhole({ name, address }));
    if (!("read" in whole)) return { ok: false, error: whole.error };
    if (whole.size === size) return whole.read(from, to);
    const cause = `${String(whole.size)} bytes came where the phone had told of ${String(size)}.`;
    return { ok: false, error: { code: "FILE_NOT_READ", cause } };
  };
}
