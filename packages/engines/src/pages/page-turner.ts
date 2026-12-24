// The pages of one piece at a time, in the copied paginator. The paginator knows nothing of the pieces around it, so it can
// never load one by itself: it would only write a warning about a chapter that failed, and then show nothing.
import type { PageDress, TurnWay } from "@app/core/contracts";
import type {
  ChapterFrameDocument,
  ChapterLoadEvent,
  Paginator,
  PaginatorSection,
} from "../vendor/foliate-js/paginator.js";
import { findFirstOnPage } from "./first-on-page.ts";
import { createBoxFitter } from "./fit-boxes.ts";
import type { ReadyPiece } from "./prepare-chapter.ts";
import { OUR_STYLES, PAGE_WIDTH } from "./page-styles.ts";

/** Turns the pages of the piece that it shows. */
export interface PageTurner {
  /**
   * Shows a piece in the place of the one before, in the same frame.
   *
   * @param from - The first page of it, or the last one for a reader who comes from behind.
   */
  readonly show: (piece: ReadyPiece, from: "start" | "end") => Promise<void>;
  /** Turns once. Returns false when the piece has no more pages that way, and then nothing has moved. */
  readonly turn: (way: TurnWay) => Promise<boolean>;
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
  /** How many pages stand side by side. */
  readonly columnCount: PageDress["columns"]["count"];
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
  setUp(paginator, options.columnCount);
  host.append(paginator);

  const isLastPage = (): boolean => paginator.page >= paginator.pages - 2; // it counts an empty page at each end too
  return {
    show: async (piece, from) => {
      layout.piece = piece;
      section = 1 - section;
      await paginator.goTo({ index: section, anchor: from === "start" ? 0 : 1 });
      // "The last page" is another text after a new layout. From here on the place is the text that he sees.
      if (from === "end" && layout.seen !== undefined) await paginator.scrollToAnchor(layout.seen);
    },
    turn: async (way) => {
      if (paginator.size === 0) return true; // the app hides its host: a page that is not drawn has none beside it
      // The window has a new size, and the engine hears of it only before the next frame. Its pages are still the old ones.
      if (layout.pageWidth !== paginator.size) paginator.render();
      // The text has grown, by a picture that arrived or a part that the reader opened. The engine hears of it only before the
      // next frame, and in Firefox 162 never (its bug 1832939): there the last pages would be lost.
      if (layout.extent !== layout.readExtent()) paginator.measure();
      if (way === "forward" ? isLastPage() : paginator.page <= 1) return false;
      await (way === "forward" ? paginator.next() : paginator.prev());
      return true;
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

/** What is known of the layout of now. */
interface Layout {
  /** The piece that is shown, or on its way into the frame. */
  piece?: ReadyPiece;
  /** The text on the page that is shown. */
  seen?: Range;
  /** How wide a page was when the piece was laid out. */
  pageWidth: number;
  /** How much room the text took when its pages were counted. */
  extent: string;
  /** Returns how much room it takes now. It is there only to be compared. */
  readonly readExtent: () => string;
}

/** Fills the frame whenever the paginator asks for it, and keeps what is known of its layout. */
function followLayout({ paginator, onFrame, onFilled, onShown }: TurnerOptions): Layout {
  let frame: ChapterFrameDocument | undefined;
  const layout: Layout = {
    pageWidth: 0,
    extent: "",
    readExtent: () => {
      if (frame === undefined) return "";
      // The body has a rectangle on each page. A box that the browser cannot divide makes the pages higher and not more.
      return `${String(frame.body.getClientRects().length)} pages, ${String(frame.documentElement.scrollHeight)} px`;
    },
  };
  const beforeLayout = (): void => {
    layout.pageWidth = paginator.size;
    frame?.documentElement.style.setProperty(PAGE_WIDTH, `${String(layout.pageWidth)}px`);
  };
  const fill = ({ detail: { doc } }: ChapterLoadEvent): void => {
    frame = doc;
    if (layout.piece !== undefined) onFilled(layout.piece.fill(doc));
    beforeLayout();
  };
  paginator.addEventListener("load", (event) => {
    onFrame(event.detail.doc);
    fill(event);
  });
  paginator.addEventListener("refill", fill);
  paginator.addEventListener("relocate", ({ detail: { range } }) => {
    layout.seen = range;
    onShown();
  });
  paginator.arrange = () => {
    beforeLayout();
    return undefined; // W1-23 sets the break before the saved sentence here too, and returns its place
  };
  const fitBoxes = createBoxFitter();
  paginator.fit = () => {
    if (frame !== undefined) fitBoxes(frame.body);
    layout.extent = layout.readExtent();
  };
  paginator.anchorFor = (seen) =>
    findFirstOnPage(seen, (box) => paginator.pageAt(box) >= paginator.page);
  return layout;
}

/** Tells the paginator how we want it, before it shows anything. */
function setUp(paginator: Paginator, columnCount: TurnerOptions["columnCount"]): void {
  for (const name of ["max-column-count", "max-column-count-portrait"]) {
    paginator.setAttribute(name, String(columnCount));
  }
  paginator.setAttribute("no-swipe", ""); // because a finger or a mouse that is dragged turns no page: only `turn` does
  paginator.setStyles(OUR_STYLES);
  paginator.open({ sections: [SECTION, SECTION] });
}
