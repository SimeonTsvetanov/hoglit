// What the kit of the page engines works with: the renderer that is tried, and a book for it.
import type { Locator } from "../locator.ts";
import type { OpenPages, PageDress, PagesOptions, PagesShown, TurnWay } from "../page-renderer.ts";
import type { ChapterDocument, Publication } from "../publication.ts";
import type { Failure, Result } from "../result.ts";

/** What the kit uses of the pages today. W1-23 adds the rest of `OpenPages`. */
export interface PagesOfKit extends Pick<OpenPages, "close"> {
  readonly turn: (to: TurnWay) => Promise<Result<Pick<PagesShown, "isEnd">>>;
}

/** One renderer with a host for it, and eyes for the kit, which knows no browser. */
export interface RendererBench {
  /**
   * Opens a book with the renderer, each time in the same host, which is empty at first and as large as a page.
   *
   * The kit uses of the pages only what is named here, so a renderer can be tried before it does everything.
   */
  readonly open: (options: Omit<PagesOptions<never>, "host">) => Promise<Result<PagesOfKit>>;
  /** Returns the text that can be read on the pages now, and nothing of the pages before and after. */
  readonly read: () => string;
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

/** A dress without a wish: black on white, in a font that every device has. */
export const PLAIN_DRESS: PageDress = {
  font: { name: "serif", files: [] },
  size: 18,
  lineSpacing: 1.5,
  margins: 24,
  textColour: "#000",
  paperColour: "#fff",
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
export function beginningOf(chapter: number): Locator {
  const around = { before: "", after: "" };
  return { chapter, charactersBefore: 0, countingRule: 1, around, progress: 0 };
}

/** Returns the options to open a book from its beginning. */
export const optionsWith = (publication: Publication): Omit<PagesOptions<never>, "host"> => ({
  publication,
  dress: PLAIN_DRESS,
  onTap: () => undefined,
});
