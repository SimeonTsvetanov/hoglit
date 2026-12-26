// A book format that exists nowhere, so that an import can be tried without a real engine. A tale is a text of two lines:
// the first says what it is, the second is JSON with its title, its cover and how many words it has. For tests only.
import {
  type BookOpener,
  defineModule,
  type EngineManifest,
  type Outline,
  type PlainErrorCode,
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
  /** Such as 12 words. Without it nobody can count them. */
  readonly words?: number;
  /** Why the whole book cannot be opened. */
  readonly refusal?: PlainErrorCode;
}

const MARK = "TALE\n";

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
  if (typeof cover !== "object") {
    return Promise.resolve({ ok: false, error: { code: "READER_FILE_DAMAGED" } });
  }
  const bytes = new TextEncoder().encode(cover.picture);
  return Promise.resolve({ ok: true, value: { bytes, mediaType: cover.mediaType } });
}

/** Returns what a tale of so many words counts: each has five letters and a space. */
export function outlineOf(words: number): Outline {
  return { countingRule: 1, chapters: [{ characters: words * 6, words }], contents: [] };
}

function countOutline({ words }: Tale): Promise<Result<Outline>> {
  return Promise.resolve(
    words === undefined
      ? { ok: false, error: { code: "READER_FILE_DAMAGED" } }
      : { ok: true, value: outlineOf(words) },
  );
}

/** An engine for recordings that takes all of them for one book. Each begins with "SONG". */
export const songEngine: EngineManifest = defineModule({
  id: "engine.song",
  wave: 1,
  what: "Made up for a test",
  needs: [],
  switchedOff: { by: ["personal"], readerNotices: "Songs do not open" },
  emits: [],
  hears: {},
  publicWords: "none",
  opens: {
    knows: () =>
      Promise.resolve(
        (firstBytes) => new TextDecoder().decode(firstBytes.subarray(0, 4)) === "SONG",
      ),
    medium: "audio",
    opener: () => {
      const recording = {
        seconds: 60,
        chapters: [],
        parts: [{ from: 0, to: 4, mediaType: "audio/mpeg", seconds: 60 }],
      };
      const book = { format: "song", title: "", authors: [], cover: undefined, recording };
      const [all, name] = ["SONG of all", "Song"];
      return Promise.resolve({
        medium: "audio",
        open: () => Promise.resolve({ ok: true, value: book }),
        gather: (files) => Promise.resolve([{ file: giveText(name, all), madeOf: files }]),
      });
    },
  },
});

/** Makes the engine of the tales. `onClose` hears of each book that is closed again. */
export function createTaleEngine(onClose: () => void): EngineManifest {
  const tell = (tale: Tale): Publication => {
    const unused = () => Promise.reject(new Error("An import does not load a chapter."));
    return {
      format: "tale",
      title: tale.title ?? "",
      authors: ["Somebody"],
      cover: tale.cover && "front",
      chapterCount: 1,
      countOutline: () => countOutline(tale),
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
      if (tale.refusal !== undefined) return { ok: false, error: { code: tale.refusal } };
      return { ok: true, value: tell(tale) };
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
      knows: () =>
        Promise.resolve(
          (firstBytes) => new TextDecoder().decode(firstBytes.subarray(0, MARK.length)) === MARK,
        ),
      opener: () => Promise.resolve(opener),
    },
  });
}
