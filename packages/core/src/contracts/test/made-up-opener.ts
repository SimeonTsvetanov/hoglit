// A book format that exists nowhere, so that the kit can be tried before the first real engine. For the test of the kit
// only.
import type { BookFile, Bytes } from "../book-file.ts";
import type { BookOpener } from "../book-opener.ts";
import type { Outline } from "../edition.ts";
import type { Publication } from "../publication.ts";
import type { Result } from "../result.ts";
import type { OpenerBench } from "./opener-kit.ts";

/** The first bytes of a tale. The chapters follow, one on each line. */
const MARK = "TALE\n";
/** Ends the chapters. The pictures follow, and only somebody who asks for one needs them. */
const END = "\nTHE END\n";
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
      const parts = `<p>${text}</p><a data-link="end"></a><img data-picture="sea" alt="">`;
      const html = `<html><body>${parts}</body></html>`;
      return whileOpen(() => ({ html, styles: [] }));
    },
    loadPicture: (name) => {
      if (name !== "sea") return Promise.reject(new Error("The tale has no such picture."));
      return whileOpen(() => ({ bytes: bytesOf("waves"), mediaType: "image/png" }));
    },
    findLink: (name) => {
      if (name !== "end") return Promise.reject(new Error("The tale has no such link."));
      return whileOpen(() => ({ chapter: chapters.length - 1, charactersBefore: 0 }));
    },
    close: () => {
      isOpen = false;
    },
  };
}

/** How many bytes the opener reads at once. */
const PART = 40;

const taleOpener: BookOpener = {
  open: async (file) => {
    let text = "";
    while (!text.includes(END)) {
      const part = await file.read(text.length, text.length + PART);
      if (!part.ok) return part;
      if (part.value.length === 0) return { ok: false, error: { code: "READER_FILE_DAMAGED" } };
      text += String.fromCharCode(...part.value);
    }
    return succeed(tellTale(text.slice(MARK.length, text.indexOf(END)).split("\n")));
  },
};

/** Creates a bench on which every promise of the kit holds, or, with another opener or `knows`, not. */
export function createTaleBench(own: Partial<OpenerBench["opens"]> = {}): OpenerBench {
  const knows = (firstBytes: Bytes): boolean =>
    String.fromCharCode(...firstBytes.subarray(0, MARK.length)) === MARK;
  return {
    opens: {
      knows: () => Promise.resolve(knows),
      opener: () => Promise.resolve(taleOpener),
      ...own,
    },
    sound: fileOf(MARK + CHAPTERS.join("\n") + END),
    large: fileOf(MARK + CHAPTERS.join("\n") + END + "waves".repeat(1000)),
    damaged: fileOf(`${MARK}Once there was a s`),
    foreign: [fileOf("Once there was a tale.")],
  };
}
