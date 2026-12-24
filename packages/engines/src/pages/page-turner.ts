// The pages of one piece at a time, in the copied paginator. The paginator knows nothing of the pieces around it, so it can
// never load one by itself: it would only write a warning about a chapter that failed, and then show nothing.
import type { PageDress, TurnWay } from "@app/core/contracts";
import type {
  ChapterFrameDocument,
  ChapterLoadEvent,
  PageAnchor,
  Paginator,
} from "../vendor/foliate-js/paginator.js";
import type { PageStart } from "./book-places.ts";
import { dressUp, renderAfter, setMargins, setUp } from "./dress-paginator.ts";
import { findFirstOnPage } from "./first-on-page.ts";
import { createBoxFitter } from "./fit-boxes.ts";
import { extentOf, writeMeasures } from "./frame-measures.ts";
import { firstBox } from "./frame-text.ts";
import { replaceInks } from "./page-inks.ts";
import { createKeptPlace, type KeptPlace } from "./kept-place.ts";
import { letFontIn } from "./page-fonts.ts";
import { chooseTabStop } from "./pass-on-input.ts";
import type { ReadyPiece } from "./prepare-chapter.ts";

/** Turns the pages of the piece that it shows. */
export interface PageTurner {
  /**
   * Shows a piece in the place of the one before, in the same frame.
   *
   * @param from - The letter that becomes the place, or the first page of the piece, or the last one for a reader who comes
   * from behind: then the place is found on that page.
   */
  readonly show: (piece: ReadyPiece, from: PageStart) => Promise<void>;
  /** Turns once. Returns false when the piece has no more pages that way, and then nothing has moved. */
  readonly turn: (way: TurnWay) => Promise<boolean>;
  /** The place of the reader: the offset of a letter in the text of the piece. No layout changes it. */
  readonly letter: () => number;
  /** Lays the piece out in a new dress. The place stays. */
  readonly wear: (dress: PageDress) => Promise<void>;
  /** The page that is shown, from 1. Two that stand side by side are one. */
  readonly page: () => number;
  readonly isLastPage: () => boolean;
  /** Returns the page on which an element of the piece begins, or nothing when it is not drawn at all. */
  readonly pageOf: (element: Element) => number | undefined;
  readonly close: () => void;
}

/** What the turner needs. */
interface TurnerOptions {
  readonly host: HTMLElement;
  readonly paginator: Paginator;
  readonly dress: PageDress;
  /** Called once, with the frame in which every piece will stand. */
  readonly onFrame: (frame: Document) => void;
  /** Called with the pictures of each piece that has come into the frame, before it is laid out. */
  readonly onFilled: (pictures: readonly Element[]) => void;
  /** Called each time that a page is shown, also the same one after a new layout. */
  readonly onShown: () => void;
}

/** Puts a paginator into the host. It shows nothing before the first `show`. */
export function createPageTurner(options: TurnerOptions): PageTurner {
  const { paginator } = options;
  const layout = followLayout(options);
  let section = 0;
  setUp(paginator, options);

  const isLastPage = (): boolean => paginator.page >= paginator.pages - 2; // it counts an empty page at each end too
  const turnOnce = async (way: TurnWay): Promise<boolean> => {
    // The text has grown, by a picture that arrived or a part that the reader opened. The engine hears of it only before the
    // next frame, and in Firefox 162 never (its bug 1832939): there the last pages would be lost.
    if (layout.extent !== layout.readExtent()) paginator.measure();
    if (way === "forward" ? isLastPage() : paginator.page <= 1) return false;
    await (way === "forward" ? paginator.next() : paginator.prev());
    layout.followReader();
    return true;
  };
  const show: PageTurner["show"] = async (piece, from) => {
    layout.piece = piece;
    layout.from = from;
    section = 1 - section;
    let isExact = typeof from === "number";
    const anchor = (): PageAnchor => {
      if (typeof from !== "number") return from === "end" ? 1 : 0;
      if (layout.firstLetter !== undefined && firstBox(layout.firstLetter) !== undefined) {
        return layout.firstLetter;
      }
      // The book hides this letter: it has no page, so one near it is shown. But while the app hides its host no letter has
      // a page, and that says nothing about this one: it stays the place.
      if (paginator.size > 0) isExact = false;
      return from / piece.text.length;
    };
    await paginator.goTo({ index: section, anchor });
    // "The last page" is another one after a new layout. `followReader` makes a letter on it the place; on a page of pictures
    // there is none, and then the paginator has to hold what stands at the top.
    if (from === "end" && layout.seen !== undefined) await paginator.scrollToAnchor(layout.seen);
    if (!isExact) layout.followReader();
  };
  return {
    show,
    turn: async (way) => {
      if (paginator.size === 0) return true; // the app hides its host: a page that is not drawn has none beside it
      if (layout.pageWidth === 0) paginator.render(); // it hid it until now, so nobody has seen these pages
      return paginator.size === layout.pageWidth
        ? turnOnce(way)
        : turnInOldWindow(paginator, layout.window, () => turnOnce(way));
    },
    letter: layout.place.letter,
    wear: (dress) => wearDress({ paginator, layout, show }, dress),
    page: () => paginator.page,
    isLastPage,
    pageOf: (element) => pageOfElement(paginator, element),
    close: () => {
      paginator.destroy();
      paginator.remove();
    },
  };
}

/** What a new dress changes. */
interface Wearer extends Pick<PageTurner, "show"> {
  readonly paginator: Paginator;
  readonly layout: Layout;
}

/** Lays the piece out in a new dress, once its font can be used: so the letters change once, and never by themselves. */
async function wearDress({ paginator, layout, show }: Wearer, dress: PageDress): Promise<void> {
  layout.wanted = dress;
  const font = layout.frame && letFontIn(layout.frame, dress.font);
  if (font !== undefined) await font;
  if (layout.wanted !== dress) return; // another one was asked for meanwhile
  const { usesPublisherStyle } = layout.dress;
  layout.dress = dress;
  dressUp(paginator, dress);
  // The styles of the book cannot be taken off a page that stands: the piece comes anew, at the same letter.
  if (layout.piece !== undefined && dress.usesPublisherStyle !== usesPublisherStyle) {
    await show(layout.piece, layout.place.letter());
  } else {
    dressInks(layout);
    paginator.render();
  }
}

/** Returns the page on which an element begins, or nothing when it is not drawn. */
function pageOfElement(paginator: Paginator, element: Element): number | undefined {
  const [box] = element.getClientRects();
  return box === undefined ? undefined : paginator.pageAt(box);
}

/**
 * Turns when the window has a new size, of which the engine hears only before the next frame. The reader still sees the old
 * pages, so he turns in them, and only then the text is laid out anew. The other way round the text that he left could go on
 * over the next one of the new pages, and the turn would lead back; or a larger page would hold more than he has read, and the
 * turn would skip it.
 */
async function turnInOldWindow(
  paginator: Paginator,
  { width, height }: Layout["window"],
  turn: () => Promise<boolean>,
): Promise<boolean> {
  const { style } = paginator;
  style.width = `${String(width)}px`;
  style.height = `${String(height)}px`;
  const hasTurned = await turn();
  style.width = "";
  style.height = "";
  paginator.render();
  return hasTurned;
}

/** What is known of the layout of now. */
interface Layout {
  dress: PageDress;
  /** The dress that was asked for last. Its font can still be on its way. */
  wanted: PageDress;
  frame?: ChapterFrameDocument;
  /** The piece that is shown, or on its way into the frame. */
  piece?: ReadyPiece;
  /** From where the piece is wanted. */
  from: PageStart;
  /** The letter with which the first page of the piece has to begin, once it stands in the frame. */
  firstLetter?: Range | undefined;
  /** The text on the page that is shown. */
  seen?: Range;
  /** How wide a page was when the piece was laid out. */
  pageWidth: number;
  /** How large the paginator was then. */
  window: Pick<DOMRect, "width" | "height">;
  /** How much room the text took when its pages were counted. */
  extent: string;
  /** Returns how much room it takes now. It is there only to be compared. */
  readonly readExtent: () => string;
  readonly place: KeptPlace;
  /** Finds the place on the page that is shown now. Only for a page to which the reader has turned. */
  readonly followReader: () => void;
}

/** Gives the inks of the book that cannot be read on this paper the ink of the page. */
function dressInks({ frame, piece, dress }: Layout): void {
  if (frame !== undefined) replaceInks(frame, piece?.inks ?? [], dress);
}

/** Fills the frame whenever the paginator asks for it, and keeps what is known of its layout. */
function followLayout({ paginator, dress, onFrame, onFilled, onShown }: TurnerOptions): Layout {
  const pageAt = (box: DOMRect): number => paginator.pageAt(box);
  const findBetterPlace = (seen: Range) => findFirstOnPage(seen, paginator.page, pageAt);
  const layout: Layout = {
    dress,
    wanted: dress,
    from: "start",
    pageWidth: 0,
    window: { width: 0, height: 0 },
    extent: "",
    readExtent: () => (layout.frame === undefined ? "" : extentOf(layout.frame)),
    place: createKeptPlace({ width: () => layout.pageWidth, pageAt }),
    followReader: () => {
      const { seen, place } = layout;
      if (seen !== undefined) place.follow(findBetterPlace(seen) ?? seen, paginator.page);
    },
  };
  /** While a new piece arrives, the paginator still shows the place of the old one in it for a moment. */
  let isArriving = false;
  const beforeLayout = (): Range | undefined => {
    measureWindow(paginator, layout);
    if (layout.frame !== undefined) {
      writeMeasures(layout.frame, layout.pageWidth / layout.dress.columns.count);
    }
    return layout.place.beforeLayout();
  };
  const fill = ({ detail: { doc } }: ChapterLoadEvent): void => {
    layout.frame = doc;
    isArriving = true;
    const { piece, from } = layout;
    renderAfter(letFontIn(doc, layout.dress.font), paginator);
    if (piece === undefined) return;
    onFilled(piece.fill(doc, layout.dress.usesPublisherStyle));
    dressInks(layout);
    chooseTabStop(doc);
    layout.place.enter(piece, doc.body, typeof from === "number" ? from : undefined);
    layout.firstLetter = beforeLayout();
  };
  paginator.addEventListener("load", (event) => {
    onFrame(event.detail.doc);
    fill(event);
  });
  paginator.addEventListener("refill", fill);
  paginator.addEventListener("relocate", ({ detail: { range, reason } }) => {
    if (reason === "navigation") isArriving = false;
    if (!isArriving && layout.place.refuseLayout()) {
      paginator.render(); // comes back here before anything is painted
      return;
    }
    layout.seen = range;
    onShown();
  });
  paginator.arrange = beforeLayout;
  const fitBoxes = createBoxFitter();
  paginator.fit = () => {
    if (layout.frame !== undefined) fitBoxes(layout.frame.body);
    layout.extent = layout.readExtent();
  };
  paginator.anchorFor = findBetterPlace;
  return layout;
}

/** Sets the margins for the window of now, and keeps how large it is. */
function measureWindow(paginator: Paginator, layout: Layout): void {
  setMargins(paginator, layout.dress);
  layout.pageWidth = paginator.size;
  layout.window = paginator.getBoundingClientRect();
}
