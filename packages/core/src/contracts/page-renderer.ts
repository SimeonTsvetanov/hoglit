// The socket of the page engines: how a screen shows an opened book, whichever engine lays out its pages.
import type { Bytes } from "./book-file.ts";
import type { Locator } from "./locator.ts";
import type { ChapterText, PageMark, SelectedText } from "./page-marks.ts";
import type { Picture, Publication } from "./publication.ts";
import type { Result } from "./result.ts";

/** A font for the pages. They are a document of their own, which does not see the fonts of the app. */
export interface PageFont {
  /** The name of the family, as in CSS. A font without files is one that the device has, such as "serif". */
  readonly name: string;
  readonly files: readonly PageFontFile[];
}

/** One file of a font: often one for each script, upright and italic. */
export interface PageFontFile {
  readonly bytes: Bytes;
  readonly style: "normal" | "italic";
  /** As in CSS: "400", or "200 900" for a file that holds every weight between the two. */
  readonly weight: string;
}

/** How the pages look. A renderer is given every value and has none of its own. */
export interface PageDress {
  readonly font: PageFont;
  /** The size of the letters, in CSS pixels. */
  readonly size: number;
  /** The height of a line, times the size. */
  readonly lineSpacing: number;
  /** The free space on the left of the text, and as much again on the right, in CSS pixels. */
  readonly margins: number;
  /** The colour of the letters, in any form of CSS. */
  readonly textColour: string;
  /** The colour of a link of the book. */
  readonly linkColour: string;
  /** The colour behind them. A colour of the book that cannot be read on it gives way to `textColour`. */
  readonly paperColour: string;
  /**
   * The colours that lie behind marked letters, by the tone that a `PageMark` names. `textColour` has to be readable on each.
   * A tone that is missing here is not drawn.
   */
  readonly markColours: Readonly<Record<string, string>>;
  /** Whether the styles of the book are used too. */
  readonly usesPublisherStyle: boolean;
  /**
   * How many pages stand side by side, and the space between two, in CSS pixels: as wide as a hinge there. The margins come on
   * top of it, and the middle of `host` lies in the middle of that space.
   */
  readonly columns: { readonly count: 1 | 2; readonly gap: number };
  /**
   * How a page of a fixed size stands in the window: whole, which is also meant when nothing is said, or as wide as the window. Then a
   * turn goes down on the page first.
   */
  readonly fit?: "page" | "width" | undefined;
  /**
   * Whether a word may be divided at the end of a line, which is also meant when nothing is said. `false` holds against the
   * book too, and against the places for a break that the book itself has put into its words.
   */
  readonly usesHyphens?: boolean | undefined;
  /**
   * How the reader goes on: page after page, which is also meant when nothing is said, or down one long roll that ends with the
   * book. On a roll `columns` only says how wide the text gets, and `fit` nothing: a page of a fixed size is as wide as the window.
   */
  readonly flow?: "pages" | "roll" | undefined;
}

/** Which way a turn goes: towards the end of the book, or towards its beginning. */
export type TurnWay = "forward" | "back";

/** What stands on the pages now. */
export interface PagesShown {
  /**
   * The place to keep: the beginning of the sentence with which the pages begin or in which they begin. When that sentence
   * began far before them, or fills the whole page before, it is the first letter on them.
   *
   * @remarks
   * Only `open`, `turn`, `goTo` and the hand that moves a roll give a new one. A new layout never does, so whoever compares two
   * places knows whether the reader has moved.
   */
  readonly place: Locator;
  /** Whether they hold the end of the book. */
  readonly isEnd: boolean;
  /**
   * The numbers of the first and the last page that are seen, from 1, and how many the book has. Only for a book with
   * `fixedPages`: any other has as many as the letters are large.
   */
  readonly page?:
    { readonly number: number; readonly last: number; readonly count: number } | undefined;
}

/** What a renderer needs to show a book. */
export interface PagesOptions<Host> {
  /**
   * Filled by the pages, and empty again after `close`. Listen for keys on the window and not here: a key that is pressed in
   * the pages goes on from here in most browsers, and in Safari it lands on the body of our page.
   */
  readonly host: Host;
  /** It has to stay open as long as the pages. They read from it and never close it. */
  readonly publication: Publication;
  /** Where to begin, as {@link OpenPages.goTo} does. Without it, at the beginning of the book. */
  readonly place?: Locator | undefined;
  readonly dress: PageDress;
  /** Hears of a tap that belongs to the reading screen: where it was, from 0 at the left edge of `host` to 1 at the right. */
  readonly onTap: (across: number) => void;
  /**
   * Says whether a tap there turns no page. Two quick taps in such a place make a page of a fixed size larger, or whole again, so
   * there a single one is told a moment later. On a picture that fills a page of text, only a tap there opens it: `glass`.
   */
  readonly isMiddle?: ((across: number) => boolean) | undefined;
  /**
   * Hears of a finger that has pushed the page aside, and answers it with {@link OpenPages.turn}. Without it a finger that is
   * dragged moves nothing.
   */
  readonly onSwipe?: ((way: TurnWay) => void) | undefined;
  /**
   * Hears where the reader has moved a roll by hand, each time it rests: `flow` in {@link PageDress}. While something is selected it
   * waits, because the reader is not reading on.
   */
  readonly onScroll?: ((shown: PagesShown) => void) | undefined;
  /**
   * Says before each turn how long it may be seen, in milliseconds. 0, or nobody to ask: the new page stands there at once. It
   * can be read and turned at once either way.
   */
  readonly slideMs?: (() => number) | undefined;
  /**
   * Hears what the reader has selected once the hand rests, and `undefined` when nothing is selected any more. The tap that
   * ends a selection is told by this alone, and not by `onTap`.
   */
  readonly onSelect?: ((selected: SelectedText | undefined) => void) | undefined;
  /** Hears of a tap on a mark with a tone, by its id and how far down the page it was (0 to 1). It is not told by `onTap` too. */
  readonly onMark?: ((id: string, down: number) => void) | undefined;
  /**
   * Hears of a tap on a link that leads to another place of the book, or beside a small one, which no finger hits. It is not
   * told by `onTap` too. Without it such a tap is one on the page.
   */
  readonly onLink?: ((link: TappedLink) => void) | undefined;
  /**
   * Lays a small magnifying glass over the corner of each picture in the text that is large enough to have something to show. Without
   * it no picture has one. Pages of a fixed size have none either: fingers make those larger where they stand.
   */
  readonly glass?: PictureGlass | undefined;
}

/** The magnifying glass on the pictures of a book. */
export interface PictureGlass {
  /** What a screen reader says of it, in the language of the app. */
  readonly label: () => string;
  /** Hears of a press on it, or on the picture itself, once the picture is read. That is not told by `onTap` too. */
  readonly onOpen: (picture: TappedPicture) => void;
}

/** A picture of the book that the reader wants to see closer. */
export interface TappedPicture {
  readonly picture: Picture;
  /** What the book says of it for those who do not see it. Often empty. */
  readonly description: string;
}

/** A link of the book that the reader has tapped. */
export interface TappedLink {
  /** Its name in the chapter, as `ChapterDocument` gives it: {@link Publication.findLink} says where it leads. */
  readonly name: string;
  /**
   * Whether it looks like the mark of a note: a number, a star or a letter, alone or in brackets, or raised above the line.
   * The book does not have to say so, and most do not.
   */
  readonly isNoteMark: boolean;
}

/** What a page begins with: the letter of a place, or the sentence in which it stands. */
export type PlaceStart = "place" | "sentence";

/**
 * The pages of one opened book.
 *
 * @remarks
 * Only `turn` and `goTo` move the place, and on a roll the hand of the reader. A new size of `host` or a new dress lays the text out again, and the pages then begin
 * with the place; the page before it is shorter for that. Where the text cannot be broken there, as in a row of a table, the
 * page only holds the place.
 *
 * **Memory.** They hold the chapter that is shown, its pictures, and at most the chapters beside it, until `close`.
 */
export interface OpenPages {
  /** What stands on the pages now. */
  readonly shown: () => PagesShown;
  /**
   * Turns once, also into the next chapter. Two turns that are asked for at once both count. At either end of the book
   * nothing moves. After a failure, such as a damaged chapter, the old pages are still there.
   */
  readonly turn: (to: TurnWay) => Promise<Result<PagesShown>>;
  /**
   * Goes to a place, and begins the page with it. When its words have changed or are gone, the page begins with a sentence
   * near it, or with a word of a very long one. When the book hides the place, a page near it is shown. After a failure the
   * old pages are still there.
   *
   * @param begin - With `"sentence"` the page begins with the sentence around the place, unless that is a long one: for words
   * that somebody wants to read, where `"place"` would leave out what stands before them.
   */
  readonly goTo: (place: Locator, begin?: PlaceStart) => Promise<Result<PagesShown>>;
  /** Changes how the pages look. Resolves when they stand in the new dress. */
  readonly wear: (dress: PageDress) => Promise<void>;
  /**
   * Draws these marks in the place of those before, also in every chapter that is shown later. One whose words are gone from
   * the book is left out: it would lie over a text that nobody has marked.
   */
  readonly mark: (marks: readonly PageMark[]) => void;
  /** Returns the ids of the marks that can be seen on the pages now, those without a tone too, in the order of the text. */
  readonly seenMarks: () => readonly string[];
  /** Ends the selection. `onSelect` hears of it. */
  readonly deselect: () => void;
  /**
   * Reads the text of a chapter, also of one that is not shown, and moves nothing. It is not kept here. A number that the book
   * does not have rejects.
   */
  readonly readText: (chapter: number) => Promise<Result<ChapterText>>;
  /** Empties `host` and lets everything go. A second time does nothing. Whoever opened the publication closes it after this. */
  readonly close: () => void;
}

/**
 * Lays a book out in pages.
 *
 * `Host` is the element that the pages fill. Core does not know the browser, so an engine names it:
 * `PageRenderer<HTMLElement>`.
 */
export interface PageRenderer<Host> {
  /** Shows a book. Resolves when its first pages can be read. After a failure `host` is empty and nothing has to be closed. */
  readonly open: (options: PagesOptions<Host>) => Promise<Result<OpenPages>>;
}
