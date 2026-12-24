// The types of paginator.js, written by us: the copied library has none. Only what our code calls. When it calls
// more, read the call in paginator.js and add a line here and in declared-names.test.ts, which looks for the name there.
// Whether its type is right, only reading tells.

/** A place in a chapter: a part of its text, an element, or a fraction of its length from 0 to 1. */
export type PageAnchor = Range | Element | number;

/** A chapter as the paginator asks for it. */
export interface PaginatorSection {
  /**
   * Makes the chapter ready. The frame starts empty whatever address this returns, but an empty text means that there is no
   * chapter. When it rejects, the engine writes a warning and shows none, so catch that before.
   */
  readonly load: () => Promise<string>;
  /** Called when another chapter takes its place. */
  readonly unload?: () => void;
  /** "no" when turning pages passes it by. */
  readonly linear?: string | null;
}

/** The document in the frame, once the paginator has prepared it (change `chapter-styles-as-sheets`). */
export interface ChapterFrameDocument extends Document {
  /** Puts the styles of the book between those of the reader. Make them with the `CSSStyleSheet` of this document's window. */
  readonly setBookSheets: (sheets: readonly CSSStyleSheet[]) => void;
}

/**
 * `load`: the frame is there and empty. `refill`: another chapter comes into the same frame (change `one-frame`). Each is the
 * moment to put the text in, before it is laid out.
 */
export type ChapterLoadEvent = CustomEvent<{
  readonly doc: ChapterFrameDocument;
  readonly index: number;
}>;

/** Another page is shown, or the same one was laid out anew. */
export type RelocateEvent = CustomEvent<{
  /**
   * "page" and "snap" are turns, "anchor" is a new layout, "navigation" and "selection" are jumps. In the flow "scrolled",
   * "scroll" is the reader's own scrolling, told a quarter of a second after it stopped, and `null` a step by `next` or
   * `prev`.
   */
  readonly reason: "anchor" | "navigation" | "page" | "scroll" | "selection" | "snap" | null;
  /** The text that can be seen. */
  readonly range: Range;
  /** The number of the chapter. */
  readonly index: number;
  /** How much of the chapter lies before this page, from 0 to 1. */
  readonly fraction?: number;
  /** How much of the chapter one page is. Missing in the flow "scrolled". */
  readonly size?: number;
}>;

/**
 * The element `<foliate-paginator>`, which lays out one chapter in pages.
 *
 * Its attributes: `flow` ("paginated" or "scrolled"), `animated`, `gap` (in %), `margin`, `max-inline-size` and
 * `max-block-size` (in px), `max-column-count` and `max-column-count-portrait`, `no-swipe` (change `no-swipe`).
 */
export class Paginator extends HTMLElement {
  /** Sets the breaks of the next layout and returns the place to show (change `arrange-before-layout`). */
  arrange?: (() => PageAnchor | undefined) | null;
  /** Makes smaller what is wider than a page, each time before the pages are counted (change `fit-before-count`). */
  fit?: (() => void) | null;
  /** Names a better place of the reader than the text that can be seen (change `anchor-on-this-page`). */
  anchorFor?: ((visible: Range) => PageAnchor | undefined) | null;
  /** The page that is shown. Page 0 and the last one are empty, for the way into the neighbours. */
  readonly page: number;
  /** How many there are, with the two empty ones. Throws before the first chapter is shown. */
  readonly pages: number;
  /** How wide a page is, in CSS pixels, by the window of now: the pages can still be those of the window before. */
  readonly size: number;
  readonly atStart: boolean;
  /** Throws before {@link Paginator.open}. */
  readonly atEnd: boolean;
  /** Hands over the book. Nothing is shown before the first {@link Paginator.goTo}. */
  open(book: {
    readonly dir?: string | null;
    readonly sections: readonly PaginatorSection[];
  }): void;
  /** Shows a chapter. Does nothing while a page turns, or when there is no such chapter. */
  goTo(target: {
    readonly index: number;
    readonly anchor?: PageAnchor | ((chapter: ChapterFrameDocument) => PageAnchor | null);
  }): Promise<void>;
  /** Turns to the next page, or into the next chapter. Does nothing while a page turns. */
  next(): Promise<void>;
  /** Turns back. Does nothing while a page turns. */
  prev(): Promise<void>;
  /** Shows the page with a place of this chapter, and keeps that place through every new layout. */
  scrollToAnchor(anchor: PageAnchor): Promise<void>;
  /** Returns the page on which a box of the chapter begins, whichever way its text runs (change `page-of-a-box`). */
  pageAt(box: DOMRect): number;
  /** Sets the styles of the reader: one text, which wins over the book, or two, the first of which yields to it. */
  setStyles(styles: string | readonly [before: string, after: string]): void;
  /** Lays the chapter out anew. */
  render(): void;
  /**
   * Counts the pages at once, after a break of ours was set (change `measure-again`). Call it only once the chapter is laid
   * out, that is after its first `relocate`: not in a listener of `load`, and never while another chapter is on its way. It
   * would then measure a frame without layout or without text, and send `relocate` for a page that is none.
   */
  measure(): void;
  /** Lets go of the chapter. Fails when none was ever shown. */
  destroy(): void;
  addEventListener(
    type: "load" | "refill",
    listener: (event: ChapterLoadEvent) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: "relocate",
    listener: (event: RelocateEvent) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener(
    type: "load" | "refill",
    listener: (event: ChapterLoadEvent) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: "relocate",
    listener: (event: RelocateEvent) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}

declare global {
  interface HTMLElementTagNameMap {
    "foliate-paginator": Paginator;
  }
}
