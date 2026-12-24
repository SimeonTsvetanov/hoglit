// Openers that are wrong in one place. For the test of the kit only: a promise that no broken opener fails would prove
// nothing.
import type { Publication } from "../publication.ts";
import { createTaleBench, tellTale } from "./made-up-opener.ts";
import type { OpenerBench } from "./opener-kit.ts";
import {
  answering,
  counting,
  giving,
  givingChapters,
  givingPictures,
  misplacing,
  readingAll,
  THROWING_WHEN_GONE,
} from "./wrong-benches.ts";

/** One opener that is wrong on purpose. */
interface BrokenOpener {
  /** What it does wrong, read after "an engine that". */
  readonly fault: string;
  readonly bench: OpenerBench;
  /** Every promise of the kit that it breaks, and no other. */
  readonly breaks: readonly string[];
}

const KNOWS = "knows its files by their first bytes, a damaged one too";
const FOREIGN = "says no to a file that is not its own and to an empty one, and bears a short one";
const LARGE = "opens a large book without reading most of it";
const CHAPTERS =
  "gives each chapter, the same however often it is asked for, and refuses one that is not there";
const PICTURES =
  "gives every picture that the cover or a chapter names, keeps none, and refuses any other name";
const OUTLINE = "counts an outline that fits the chapters";
const DAMAGED = "answers a damaged file with a failure, and does not throw";
const UNREADABLE =
  "hands on the failure of a file that cannot be read, also while the book is open";
const APART = "keeps two open books apart";
const CLOSED = "refuses every call once it is closed, and can be closed twice";

/** Creates a bench on which every open book gives the chapters of the one that was opened last. */
function mixingBooks(): OpenerBench {
  let last: Publication | undefined;
  return giving((book) => {
    last = book;
    return { loadChapter: (chapter) => (last ?? book).loadChapter(chapter) };
  });
}

/** Creates a bench on which a chapter carries how many were asked for before it. */
function countingRequests(): OpenerBench {
  let asked = 0;
  return givingChapters(() => {
    asked += 1;
    return { styles: [String(asked)] };
  });
}

/** Creates a bench on which closing a book a second time throws. */
const closingOnce = (): OpenerBench =>
  giving(({ close }) => {
    let isClosed = false;
    return {
      close: () => {
        if (isClosed) throw new Error("It is closed already.");
        isClosed = true;
        close();
      },
    };
  });

const KEPT_BYTES = Uint8Array.of(1, 2, 3);

/** Openers with a wrong `knows`, and one that reads too much. */
const WRONG_ABOUT_FILES: readonly BrokenOpener[] = [
  {
    fault: "does not know its own files",
    bench: createTaleBench({ knows: () => false }),
    breaks: [KNOWS],
  },
  {
    fault: "knows only a file with a sound end",
    bench: createTaleBench({ knows: (bytes) => bytes.at(-1) === "\n".charCodeAt(0) }),
    breaks: [KNOWS],
  },
  {
    fault: "knows every file that is not empty",
    bench: createTaleBench({ knows: ({ length }) => length > 0 }),
    breaks: [FOREIGN],
  },
  {
    fault: "was never tried on a file that is not its own",
    bench: { ...createTaleBench(), foreign: [] },
    breaks: [FOREIGN],
  },
  {
    fault: "looks for a wrong letter, and finds none in an empty file",
    bench: createTaleBench({
      knows: (bytes) =>
        bytes.subarray(0, 4).every((byte, index) => byte === "TALE".charCodeAt(index)),
    }),
    breaks: [FOREIGN],
  },
  {
    fault: "throws for a file shorter than its mark",
    bench: createTaleBench({
      knows: ({ buffer, length }) =>
        length > 0 && new DataView(buffer).getUint32(0) === 0x54_41_4c_45, // "TALE"
    }),
    breaks: [FOREIGN],
  },
  { fault: "reads the whole file to open it", bench: readingAll(), breaks: [LARGE] },
];

/** Openers of books with wrong chapters or pictures. */
const WRONG_ABOUT_PARTS: readonly BrokenOpener[] = [
  {
    fault: "gives another chapter the second time",
    bench: countingRequests(),
    breaks: [CHAPTERS],
  },
  {
    fault: "gives the last chapter for one after it",
    bench: giving(({ loadChapter, chapterCount }) => ({
      loadChapter: (chapter) => loadChapter(Math.min(chapter, chapterCount - 1)),
    })),
    breaks: [CHAPTERS],
  },
  {
    fault: "gives the first chapter for one before it",
    bench: giving(({ loadChapter }) => ({
      loadChapter: (chapter) => loadChapter(Math.max(chapter, 0)),
    })),
    breaks: [CHAPTERS],
  },
  {
    fault: "gives a chapter for half a number",
    bench: giving(({ loadChapter }) => ({
      loadChapter: (chapter) => loadChapter(Math.floor(chapter)),
    })),
    breaks: [CHAPTERS],
  },
  {
    fault: "opens a book without a chapter",
    bench: giving(() => ({
      chapterCount: 0,
      loadChapter: () => Promise.reject(new Error("There is none.")),
    })),
    breaks: [CHAPTERS, OUTLINE],
  },
  {
    fault: "names a cover that is not there",
    bench: giving(() => ({ cover: "land" })),
    breaks: [PICTURES, UNREADABLE], // because the cover is also asked for when the file is gone
  },
  {
    fault: "names a picture in a chapter that is not there",
    bench: givingChapters(() => ({ html: '<img data-picture="land">' })),
    breaks: [PICTURES],
  },
  {
    fault: "names a picture in single quotes",
    bench: givingChapters(() => ({ html: "<img data-picture='sea'>" })),
    breaks: [PICTURES, CLOSED], // because a name that cannot be read cannot be asked of a closed book either
  },
  {
    fault: "gives a page for a picture",
    bench: givingPictures(() => ({ mediaType: "text/html" })),
    breaks: [PICTURES],
  },
  {
    fault: "gives a picture without bytes",
    bench: givingPictures(() => ({ bytes: new Uint8Array(0) })),
    breaks: [PICTURES],
  },
  {
    fault: "keeps the bytes of a picture and gives them to everyone",
    bench: givingPictures(() => ({ bytes: KEPT_BYTES })),
    breaks: [PICTURES],
  },
  {
    fault: "gives the cover for a picture that is not there",
    bench: giving(({ loadPicture }) => ({ loadPicture: () => loadPicture("sea") })),
    breaks: [PICTURES],
  },
];

/** Openers that count a wrong outline. */
const WRONG_ABOUT_OUTLINE: readonly BrokenOpener[] = [
  {
    fault: "forgets a chapter in the outline",
    bench: counting(({ chapters }) => ({ chapters: chapters.slice(1), contents: [] })),
    breaks: [OUTLINE],
  },
  {
    fault: "counts a chapter too many",
    bench: counting(({ chapters }) => ({ chapters: [...chapters, { characters: 0, words: 0 }] })),
    breaks: [OUTLINE],
  },
  {
    fault: "lets an entry of the contents begin behind the end of its chapter",
    bench: misplacing({ charactersBefore: 1000 }),
    breaks: [OUTLINE],
  },
  {
    fault: "lets an entry of the contents lead to a chapter that is not there",
    bench: misplacing({ chapter: 99 }),
    breaks: [OUTLINE],
  },
  {
    fault: "counts an outline that an edition cannot store",
    bench: misplacing({ charactersBefore: -5 }),
    breaks: [OUTLINE],
  },
];

/** Openers that fail in a wrong way. */
const WRONG_ABOUT_FAILURES: readonly BrokenOpener[] = [
  {
    fault: "opens a damaged file as if it were sound",
    bench: { ...createTaleBench(), damaged: createTaleBench().sound },
    breaks: [DAMAGED],
  },
  {
    fault: "throws for every failure",
    bench: answering((opened) => {
      if (!opened.ok) throw new Error(`The file is bad: ${opened.error.code}.`);
      return opened;
    }),
    breaks: [DAMAGED, UNREADABLE],
  },
  {
    fault: "calls every failure damage",
    bench: answering((opened) =>
      opened.ok ? opened : { ok: false, error: { code: "READER_FILE_DAMAGED" } },
    ),
    breaks: [UNREADABLE],
  },
  ...Object.entries(THROWING_WHEN_GONE).map(([part, bench]) => ({
    fault: `throws for the ${part} when the file is gone`,
    bench,
    breaks: [UNREADABLE],
  })),
  {
    fault: "calls it damage when the file is gone while the book is open",
    bench: giving(({ loadChapter }, file) => ({
      loadChapter: async (chapter) =>
        (await file.read(0, 1)).ok
          ? loadChapter(chapter)
          : { ok: false, error: { code: "READER_FILE_DAMAGED" } },
    })),
    breaks: [UNREADABLE],
  },
];

/** Openers of books that end too early, too late or together. A new tale stands for a part that nobody closes. */
const WRONG_ABOUT_CLOSING: readonly BrokenOpener[] = [
  {
    fault: "gives the chapters of the book that was opened last",
    bench: mixingBooks(),
    breaks: [APART],
  },
  {
    fault: "goes on giving chapters of a closed book",
    bench: giving(() => ({ loadChapter: tellTale().loadChapter })),
    breaks: [CLOSED],
  },
  {
    fault: "goes on counting a closed book",
    bench: giving(() => ({ countOutline: tellTale().countOutline })),
    breaks: [CLOSED],
  },
  {
    fault: "goes on giving pictures of a closed book, which has no cover",
    bench: giving(() => ({ cover: undefined, loadPicture: tellTale().loadPicture })),
    breaks: [CLOSED],
  },
  {
    fault: "cannot be closed twice",
    bench: closingOnce(),
    breaks: [CLOSED],
  },
];

/** Together they break every promise of the kit. */
export const BROKEN_OPENERS: readonly BrokenOpener[] = [
  ...WRONG_ABOUT_FILES,
  ...WRONG_ABOUT_PARTS,
  ...WRONG_ABOUT_OUTLINE,
  ...WRONG_ABOUT_FAILURES,
  ...WRONG_ABOUT_CLOSING,
];
