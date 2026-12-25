// What the kit of the page engines works with: the renderer that is tried, and a book for it.
import type { Locator } from "../locator.ts";
import type { OpenPages, PageDress, PagesOptions } from "../page-renderer.ts";
import type { ChapterDocument, Publication } from "../publication.ts";
import type { Failure, Result } from "../result.ts";

/** One renderer with a host for it, and eyes for the kit, which knows no browser. */
export interface RendererBench {
  /**
   * Opens a book with the renderer, each time in the same host, which is empty at first and as large as a page: some hundred
   * letters in the size of {@link PLAIN_DRESS}.
   */
  readonly open: (options: Omit<PagesOptions<never>, "host">) => Promise<Result<OpenPages>>;
  /** Returns the text that can be read on the pages now, and nothing of the pages before and after. */
  readonly read: () => string;
  /** Returns the letters on the pages that lie on the colour of {@link KIT_TONE}, a space between two pieces. */
  readonly readMarked: () => string;
  /** Selects these words on the pages as a reader does, and waits until the pages have told it. */
  readonly select: (words: string) => Promise<void>;
  /**
   * Gives the host another size and waits until the pages stand in it. Each share is one of the size at the beginning, from 0
   * to 1.
   */
  readonly resize: (shareOf: { readonly width: number; readonly height: number }) => Promise<void>;
  /** Tells whether nothing is left in the host. */
  readonly isEmpty: () => boolean;
  /**
   * Returns everything that got out of the pages so far: each message that begins with {@link ESCAPE_MESSAGE}, and each
   * request to {@link ESCAPE_HOST}. Waits as long as a script or a request needs.
   */
  readonly listEscapes: () => Promise<readonly string[]>;
}

/** How the message begins that a script of the book sends to the outermost window when it runs. */
export const ESCAPE_MESSAGE = "escaped: ";
/** The host of every address in the book. By RFC 2606 it never leads anywhere. */
export const ESCAPE_HOST = "escaped.invalid";

/** The one tone for which the dress of the kit has a colour. */
export const KIT_TONE = "yellow";

/** A dress without a wish: black on white, in a font that every device has. */
export const PLAIN_DRESS: PageDress = {
  font: { name: "serif", files: [] },
  size: 18,
  lineSpacing: 1.5,
  margins: 24,
  textColour: "#000",
  linkColour: "#00c",
  paperColour: "#fff",
  markColours: { [KIT_TONE]: "#ffee88" },
  usesPublisherStyle: true,
  columns: { count: 1, gap: 0 },
};

/** What a chapter answers that cannot be read. */
export const UNREADABLE: Failure = { code: "STORAGE_BLOCKED" };

/** Creates an opened book with these chapters. */
export function createBook(
  chapters: readonly ChapterDocument[],
  own: Partial<Publication> = {},
): Publication {
  const missing = (what: string) => () => Promise.reject(new Error(`The book has no ${what}.`));
  return {
    format: "kit",
    title: "A tale",
    authors: [],
    chapterCount: chapters.length,
    countOutline: missing("outline"),
    loadChapter: (chapter) => {
      const value = chapters[chapter];
      return value === undefined ? missing("such chapter")() : Promise.resolve({ ok: true, value });
    },
    loadPicture: missing("picture"),
    close: () => undefined,
    ...own,
  };
}

/** Returns the place at the beginning of a chapter. */
export const beginningOf = (chapter: number): Locator => roughPlace(chapter, 0);

/** Returns a place without words, which only says how far into a chapter it lies, from 0 to 1: as a slider would. */
export function roughPlace(chapter: number, progress: number): Locator {
  const around = { before: "", after: "" };
  return { chapter, charactersBefore: 0, countingRule: 1, around, progress };
}

/** Returns the options to open a book from its beginning. */
export const optionsWith = (publication: Publication): Omit<PagesOptions<never>, "host"> => ({
  publication,
  dress: PLAIN_DRESS,
  onTap: () => undefined,
});
