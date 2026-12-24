// A book format that exists nowhere, so that an import can be tried without a real engine. A tale is a text of two lines:
// the first says what it is, the second is JSON with its title and its cover. For tests only.
import {
  type BookOpener,
  defineModule,
  type EngineManifest,
  type Picture,
  type Publication,
  type Result,
} from "@app/core/contracts";
import type { GivenFile } from "@app/platform/files";
import { fileOfBlob } from "@app/platform/storage";

/** What stands in the second line of a tale. */
export interface Tale {
  readonly title?: string;
  /** The cover, or `"damaged"` for one that cannot be loaded, or `"mistake"` for one that shows a mistake of the engine. */
  readonly cover?: { readonly picture: string; readonly mediaType: string } | "damaged" | "mistake";
  /** Whether the whole book cannot be opened. */
  readonly isDamaged?: boolean;
}

const MARK = "TALE\n";
/** No code says "this book is damaged" before W1-13, so another one stands for it. */
const DAMAGED = { ok: false, error: { code: "RECORD_DAMAGED" } } as const;

/** Makes a file of a text, as the reader gives one. */
export function giveText(name: string, text: string): GivenFile {
  return { name, ...fileOfBlob(new Blob([text])) };
}

/** Makes a tale, as the reader gives one. */
export function giveTale(name: string, tale: Tale): GivenFile {
  return giveText(name, MARK + JSON.stringify(tale));
}

/** Returns the SHA-256 of a whole file as the browser or Node computes it: not with our code, so it can prove ours. */
export async function fingerprintOf(file: GivenFile): Promise<string> {
  const read = await file.read(0, file.size);
  if (!read.ok) throw new Error("The made-up file cannot be read.");
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", read.value));
  return Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function loadCover({ cover }: Tale): Promise<Result<Picture>> {
  if (cover === "mistake") return Promise.reject(new Error("The engine lost the cover."));
  if (typeof cover !== "object") return Promise.resolve(DAMAGED);
  const bytes = new TextEncoder().encode(cover.picture);
  return Promise.resolve({ ok: true, value: { bytes, mediaType: cover.mediaType } });
}

/** Makes the engine of the tales. `onClose` hears of each book that is closed again. */
export function createTaleEngine(onClose: () => void): EngineManifest {
  const tell = (tale: Tale): Publication => {
    const unused = () => Promise.reject(new Error("An import does not read the text of a book."));
    return {
      format: "tale",
      title: tale.title ?? "",
      authors: ["Somebody"],
      cover: tale.cover && "front",
      chapterCount: 1,
      countOutline: unused,
      loadChapter: unused,
      loadPicture: () => loadCover(tale),
      close: onClose,
    };
  };
  const opener: BookOpener = {
    open: async (file) => {
      const read = await file.read(MARK.length, file.size);
      if (!read.ok) return read;
      // because every tale of the tests is made by `giveTale`
      const tale = JSON.parse(new TextDecoder().decode(read.value)) as Tale;
      return tale.isDamaged ? DAMAGED : { ok: true, value: tell(tale) };
    },
  };
  return defineModule({
    id: "engine.tale",
    wave: 1,
    what: "Made up for a test",
    needs: [],
    switchedOff: { by: ["personal"], readerNotices: "Tales do not open" },
    emits: [],
    hears: {},
    publicWords: "none",
    opens: {
      knows: (firstBytes) => new TextDecoder().decode(firstBytes.subarray(0, MARK.length)) === MARK,
      opener: () => Promise.resolve(opener),
    },
  });
}
