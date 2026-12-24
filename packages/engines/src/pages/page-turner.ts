// The pages of one piece at a time, in the copied paginator. The paginator knows nothing of the pieces around it, so it can
// never load one by itself: it would only write a warning about a chapter that failed, and then show nothing.
import type { PageDress, TurnWay } from "@app/core/contracts";
import type {
  ChapterFrameDocument,
  ChapterLoadEvent,
  PageAnchor,
  Paginator,
  PaginatorSection,
} from "../vendor/foliate-js/paginator.js";
import type { PageStart } from "./book-places.ts";
import { findFirstOnPage } from "./first-on-page.ts";
import { createBoxFitter } from "./fit-boxes.ts";
import { firstBox } from "./frame-text.ts";
import { createKeptPlace, type KeptPlace } from "./kept-place.ts";
import { chooseTabStop } from "./pass-on-input.ts";
import type { ReadyPiece } from "./prepare-chapter.ts";
import { PAGE_LENGTH, PAGE_WIDTH, styleOfPages } from "./page-styles.ts";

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
  /** Lays the piece out in a new dress. */
  readonly wear: (dress: PageDress) => void;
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

/**
 * A chapter, as the paginator knows it. Two of them, because it shows one anew only under another number than before. It never
 * opens the address (change `empty-frame` of the copied engine), and "no" says that no turn leads from the one to the other.
 */
const SECTION: PaginatorSection = {
  load: () => Promise.resolve("the piece is put in by us"),
  linear: "no",
};

/** Puts a paginator into the host. It shows nothing before the first `show`. */
export function createPageTurner(options: TurnerOptions): PageTurner {
  const { host, paginator } = options;
  const layout = followLayout(options);
  let section = 0;
  setUp(paginator);
  dressUp(paginator, options.dress);
  host.append(paginator);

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
  return {
    show: async (piece, from) => {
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
    },
    turn: async (way) => {
      if (paginator.size === 0) return true; // the app hides its host: a page that is not drawn has none beside it
      if (layout.pageWidth === 0) paginator.render(); // it hid it until now, so nobody has seen these pages
      return paginator.size === layout.pageWidth
        ? turnOnce(way)
        : turnInOldWindow(paginator, layout.window, () => turnOnce(way));
    },
    letter: layout.place.letter,
    wear: (dress) => {
      dressUp(paginator, dress);
      paginator.render();
    },
    page: () => paginator.page,
    isLastPage,
    pageOf: (element) => {
      const [box] = element.getClientRects();
      return box === undefined ? undefined : paginator.pageAt(box);
    },
    close: () => {
      paginator.destroy();
      paginator.remove();
    },
  };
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

/** Fills the frame whenever the paginator asks for it, and keeps what is known of its layout. */
function followLayout({ paginator, onFrame, onFilled, onShown }: TurnerOptions): Layout {
  let frame: ChapterFrameDocument | undefined;
  const pageAt = (box: DOMRect): number => paginator.pageAt(box);
  const findBetterPlace = (seen: Range): Range | undefined =>
    findFirstOnPage(seen, paginator.page, pageAt);
  const layout: Layout = {
    from: "start",
    pageWidth: 0,
    window: { width: 0, height: 0 },
    extent: "",
    readExtent: () => {
      if (frame === undefined) return "";
      // The body has a rectangle on each page. A box that the browser cannot divide makes the pages higher and not more.
      return `${String(frame.body.getClientRects().length)} pages, ${String(frame.documentElement.scrollHeight)} px`;
    },
    place: createKeptPlace({ width: () => layout.pageWidth, pageAt }),
    followReader: () => {
      const { seen, place } = layout;
      if (seen !== undefined) place.follow(findBetterPlace(seen) ?? seen, paginator.page);
    },
  };
  /** While a new piece arrives, the paginator still shows the place of the old one in it for a moment. */
  let isArriving = false;
  const beforeLayout = (): Range | undefined => {
    layout.pageWidth = paginator.size;
    layout.window = paginator.getBoundingClientRect();
    if (frame !== undefined) writeMeasures(frame, layout.pageWidth);
    return layout.place.beforeLayout();
  };
  const fill = ({ detail: { doc } }: ChapterLoadEvent): void => {
    frame = doc;
    isArriving = true;
    const { piece, from } = layout;
    if (piece === undefined) return;
    onFilled(piece.fill(doc));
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
    if (frame !== undefined) fitBoxes(frame.body);
    layout.extent = layout.readExtent();
  };
  paginator.anchorFor = findBetterPlace;
  return layout;
}

/** Writes down for our styles what they cannot know by themselves: how large one page is. */
function writeMeasures(
  { documentElement: root, body, defaultView }: Document,
  width: number,
): void {
  const isAcross = defaultView?.getComputedStyle(body).writingMode === "horizontal-tb";
  root.style.setProperty(PAGE_WIDTH, `${String(width)}px`);
  root.style.setProperty(PAGE_LENGTH, isAcross ? "100vh" : "100vw");
}

/** Tells the paginator how we want it, before it shows anything. */
function setUp(paginator: Paginator): void {
  paginator.setAttribute("no-swipe", ""); // because a finger or a mouse that is dragged turns no page: only `turn` does
  paginator.open({ sections: [SECTION, SECTION] });
}

/** Tells the paginator how the pages look, from the next layout on. */
function dressUp(paginator: Paginator, dress: PageDress): void {
  for (const name of ["max-column-count", "max-column-count-portrait"]) {
    paginator.setAttribute(name, String(dress.columns.count));
  }
  paginator.setStyles(styleOfPages(dress));
}
