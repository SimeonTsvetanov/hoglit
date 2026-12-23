// A book format that exists nowhere, so that the kit can be tried before the first real engine. For the test of the kit only.
import type { BookFile, Bytes } from "../book-file.ts";
import type { BookOpener } from "../book-opener.ts";
import type { Outline } from "../edition.ts";
import type { Publication } from "../publication.ts";
import type { Result } from "../result.ts";
import type { OpenerBench } from "./opener-kit.ts";

/** The first bytes of a tale. The chapters follow, one on each line. */
const MARK = "TALE\n";
/** Stands for a chapter that ends in the middle. */
const TORN = "~";
/** The last one has no text, like a page with only a picture. */
const CHAPTERS = ["Once there was a sea.", "It is there still.", ""];

/** Turns a text into bytes, one for each letter. The letters of a tale are plain English ones. */
const bytesOf = (text: string): Bytes => Uint8Array.from(text, (letter) => letter.charCodeAt(0));

const succeed = <Value>(value: Value): Promise<Result<Value>> =>
  Promise.resolve({ ok: true, value });

/** Makes a file out of a text, in memory. */
function fileOf(text: string): BookFile {
  const bytes = bytesOf(text);
  return { size: bytes.length, read: (from, to) => succeed(bytes.slice(from, to)) };
}

/** Creates an opened tale. Without other chapters it is the one in the sound file of the bench. */
export function tellTale(chapters: readonly string[] = CHAPTERS): Publication {
  let isOpen = true;
  /** Answers like a real engine: later, and never after the book was closed. */
  const whileOpen = <Value>(find: () => Value): Promise<Result<Value>> => {
    if (!isOpen) return Promise.reject(new Error("The tale is closed. Open its file again."));
    return succeed(find());
  };
  const countOutline = (): Outline => ({
    countingRule: 1,
    chapters: chapters.map((text) => ({
      characters: text.length,
      words: text.match(/\S+/g)?.length ?? 0,
    })),
    contents: [{ title: "The end", depth: 0, chapter: chapters.length - 1, charactersBefore: 0 }],
  });
  return {
    format: "tale",
    title: "A tale",
    authors: [],
    cover: "sea",
    chapterCount: chapters.length,
    countOutline: () => whileOpen(countOutline),
    loadChapter: (chapter) => {
      const text = chapters[chapter];
      if (text === undefined) return Promise.reject(new Error("The tale has no such chapter."));
      const html = `<html><body><p>${text}</p><img data-picture="sea" alt=""></body></html>`;
      return whileOpen(() => ({ html, styles: [] }));
    },
    loadPicture: (name) => {
      if (name !== "sea") return Promise.reject(new Error("The tale has no such picture."));
      return whileOpen(() => ({ bytes: bytesOf("waves"), mediaType: "image/png" }));
    },
    close: () => {
      isOpen = false;
    },
  };
}

const taleOpener: BookOpener = {
  open: async (file) => {
    // All at once, because a tale is a few words. A real engine reads part by part, as `BookFile` asks.
    const read = await file.read(0, file.size);
    if (!read.ok) return read;
    const text = String.fromCharCode(...read.value);
    // No code says "this book is damaged" before W1-13; the kit asks only for a failure.
    if (text.endsWith(TORN)) return { ok: false, error: { code: "RECORD_DAMAGED" } };
    return succeed(tellTale(text.slice(MARK.length).split("\n")));
  },
};

/** Creates a bench on which every promise of the kit holds, or, with another opener or `knows`, not. */
export function createTaleBench(own: Partial<OpenerBench["opens"]> = {}): OpenerBench {
  const knows = (firstBytes: Bytes): boolean =>
    String.fromCharCode(...firstBytes.subarray(0, MARK.length)) === MARK;
  return {
    opens: { knows, opener: () => Promise.resolve(taleOpener), ...own },
    sound: fileOf(MARK + CHAPTERS.join("\n")),
    damaged: fileOf(`${MARK}Once there was a s${TORN}`),
    foreign: [fileOf("Once there was a tale.")],
  };
}
