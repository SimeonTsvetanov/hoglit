// An opened book, as every format engine gives it: plain values and texts, so that whoever shows, keeps or converts a book
// does not know its format, and so that core, which knows no browser, can describe and test it.
import type { Bytes } from "./book-file.ts";
import type { Outline, TextPoint } from "./edition.ts";
import type { Result } from "./result.ts";

/** A picture out of a book. It belongs to whoever asked for it: the publication keeps no copy. */
export interface Picture {
  readonly bytes: Bytes;
  /** What a browser needs to draw them, such as "image/jpeg". */
  readonly mediaType: string;
}

/**
 * One chapter, ready to be laid out. It belongs to whoever asked for it, and is gone when they let it go.
 *
 * @remarks
 * It is a text and no `Document`: a text can come from a worker, and be tested without a browser. Reading it a second time
 * takes about 15 ms for 130,000 characters on a processor slowed four times (Chromium, 2026-12-23).
 */
export interface ChapterDocument {
  /**
   * The whole chapter as one HTML document, with its language and the classes that `styles` speak of. The text of its body
   * is the text that the outline counts and that a `Locator` points into.
   *
   * It holds no script and no address. A picture has its name in `data-picture` in the place of its address, on an `img` as
   * on an `image` of an SVG: `<img data-picture="p3" alt="The sea">`. The name is made up by the engine, of
   * letters, digits, "-" and "_" only, and stands in double quotes: so it can also be found without a browser.
   *
   * A link to another place in the book has a name of the same form in `data-link`, for {@link Publication.findLink}:
   * `<a data-link="l7">`. One that leads out of the book has none, and is only a text.
   */
  readonly html: string;
  /** The publisher's style sheets in their order, without an address. Apart, because a reader can switch them off. */
  readonly styles: readonly string[];
}

/** The points that a page is drawn for. */
export interface PageRoom {
  readonly width: number;
  readonly height: number;
}

/** What a book has whose pages are pictures of their own, such as a comic. Each chapter of it is one page. */
export interface FixedPages {
  /** Which way the pages follow one another: `"rtl"` in a manga, where the first one stands on the right. */
  readonly direction: "ltr" | "rtl";
  /**
   * Draws a page anew each time. A number that the book does not have rejects.
   *
   * @param room - So many points across and down it is wanted to fill, whole. A format that has its pages as pictures gives them
   * as they are.
   */
  readonly draw: (page: number, room: PageRoom) => Promise<Result<Picture>>;
}

/**
 * An opened book, from `BookOpener.open` until {@link Publication.close}.
 *
 * @remarks
 * **Memory.** The bytes of the file stay in the file. A publication holds only what it needs to find its parts, such as the
 * list of files in a ZIP, and gives chapters and pictures away one at a time.
 *
 * **Failures.** So the file is read as long as the book is open, and can go away meanwhile. Then `countOutline`,
 * `loadChapter`, `loadPicture` and `findLink` answer with the failure that the file gave. They do not reject for that.
 *
 * What a file says about itself is given as it stands there. `core.library` makes it fit to be shown.
 */
export interface Publication {
  /** The name of the format, such as "epub": the `format` of the stored edition. */
  readonly format: string;
  /** Empty when the file names none. */
  readonly title: string;
  /** Empty when the file names none. */
  readonly authors: readonly string[];
  /** A language tag, such as "bg". */
  readonly language?: string | undefined;
  readonly series?: { readonly name: string; readonly number?: number | undefined } | undefined;
  /** The name of the picture on the cover, for `loadPicture`. */
  readonly cover?: string | undefined;
  /** At least one. A chapter is one part of the file in its reading order, counted from 0, as in a `Locator`. */
  readonly chapterCount: number;
  /** Missing in a book whose text flows. With it the chapters hold the text of their pages, which can be none. */
  readonly fixedPages?: FixedPages | undefined;
  /**
   * Counts the text of every chapter and finds the contents. Slow, because it walks through the whole book, one chapter in
   * memory at a time: ask once, when the book is added, and keep the answer in its edition.
   */
  readonly countOutline: () => Promise<Result<Outline>>;
  /** Reads one chapter anew each time. A number that the book does not have is a mistake of the caller, and rejects. */
  readonly loadChapter: (chapter: number) => Promise<Result<ChapterDocument>>;
  /**
   * Reads one picture anew each time, by its name in `cover` or in a chapter. A name that the book did not give is a mistake
   * of the caller, and rejects.
   */
  readonly loadPicture: (name: string) => Promise<Result<Picture>>;
  /**
   * Finds the letter to which a link leads, by its name in a chapter. A name that the book did not give is a mistake of the
   * caller, and rejects. It reads the chapter to which the link leads, so ask when the link is tapped.
   *
   * Missing when no chapter of this format names a link.
   */
  readonly findLink?: ((name: string) => Promise<Result<TextPoint>>) | undefined;
  /**
   * Lets go of everything the publication holds. Whoever opened it closes it, once nobody shows it any more; a second time
   * does nothing. What was given away before stays good, and every later call rejects. What is under way at that moment may
   * end either way: do not wait for it.
   */
  readonly close: () => void;
}
