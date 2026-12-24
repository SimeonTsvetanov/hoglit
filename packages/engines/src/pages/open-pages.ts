// Opens a book: puts its chapters, piece by piece, into the pages. Where a turn or a jump leads stands in moves.ts.
import type { OpenPages, PagesOptions, Result } from "@app/core/contracts";
import "../vendor/foliate-js/paginator.js"; // makes the element <foliate-paginator> known
import type { Paginator } from "../vendor/foliate-js/paginator.js";
import { findOpening } from "./book-places.ts";
import { createMoves, type PieceViewer } from "./moves.ts";
import { createNearChapters, type NearChapters, type PieceInBook } from "./near-chapters.ts";
import { createNearPictures, type NearPictures } from "./near-pictures.ts";
import { createPageSlide, type PageSlide } from "./page-slide.ts";
import { createPageTurner } from "./page-turner.ts";
import { passOnInput } from "./pass-on-input.ts";
import { prepareChapter } from "./prepare-chapter.ts";

/**
 * The two walls between a book and the reader that this module builds itself. The third, the security policy, belongs to the
 * page. They are an argument so that the tests can take one away and see whether the others hold. The app leaves the argument
 * out and gets both.
 */
export interface Walls {
  /** The cleaning: makes a chapter ready to be put into its frame. */
  readonly prepare: typeof prepareChapter;
  /** The locked frame: the paginator makes one that runs no script, unless it is told otherwise. */
  readonly createPaginator: () => Paginator;
}

const WALLS: Walls = {
  prepare: prepareChapter,
  createPaginator: () => document.createElement("foliate-paginator"),
};

/**
 * Shows a book from `options.place` on, or from its beginning. Resolves when the text can be read; the pictures follow. When
 * `host` leaves the page before that, it resolves too, and the pages are closed already.
 *
 * @returns The failure of the publication when it cannot give the chapter. Then `host` was not touched.
 */
export async function openPages(
  options: PagesOptions<HTMLElement>,
  { prepare, createPaginator }: Walls = WALLS,
): Promise<Result<OpenPages>> {
  const chapters = createNearChapters(options.publication, prepare);
  const opening = await findOpening(options.place, chapters);
  if (!opening.ok) return opening;

  const paginator = createPaginator();
  const slide = createPageSlide(paginator, options.slideMs);
  const viewer = createPieceViewer(options, { paginator, slide }, chapters);
  const showing = viewer.show(opening.value);
  const moves = createMoves(viewer, chapters, opening.value);
  if (!(await isShownOnPage(showing, paginator))) viewer.close();
  const turn: OpenPages["turn"] = async (way) => {
    const turned = await moves.turn(way);
    slide.settle(); // when nothing has turned: at the end of the book, or after a failure
    return turned;
  };
  return { ok: true, value: { ...moves, turn, close: viewer.close } };
}

/**
 * Waits for the first page, and tells whether it is there. It is not when the paginator leaves the page first, because the
 * reader tapped Back while the book opened: a frame outside the page never loads, and `showing` would wait for it for ever.
 * Later pieces come into the same frame, so only the first one can wait like that.
 */
async function isShownOnPage(showing: Promise<void>, paginator: Paginator): Promise<boolean> {
  const { promise: gone, resolve: tellGone } = Promise.withResolvers<false>();
  const lookForIt = (): void => {
    // A moment later, because `destroy` fails until the paginator has made its frame.
    if (!paginator.isConnected) setTimeout(tellGone, 0, false);
  };
  const observer = new MutationObserver(lookForIt);
  observer.observe(document, { childList: true, subtree: true });
  lookForIt(); // the host may have left while the chapter was read
  try {
    return await Promise.race([showing.then(() => true), gone]);
  } finally {
    observer.disconnect();
  }
}

function createPieceViewer(
  { host, publication, dress, onTap, onSwipe }: PagesOptions<HTMLElement>,
  { paginator, slide }: { readonly paginator: Paginator; readonly slide: PageSlide },
  chapters: NearChapters,
): PieceViewer {
  let at: PieceInBook | undefined;
  let pictures: NearPictures | undefined;
  const listenIn = passOnInput({ paginator, host, onTap, onSwipe, slide });
  const turner = createPageTurner({
    host,
    paginator,
    dress,
    onFrame: (frame) => {
      // A screen reader says it on the way into the frame.
      frame.defaultView?.frameElement?.setAttribute("aria-label", publication.title);
      slide.begin(frame);
      listenIn(frame);
    },
    onFilled: (elements) => {
      pictures?.release();
      pictures = createNearPictures(publication, elements, turner);
    },
    onShown: planAfterPaint(() => {
      if (at === undefined) return;
      pictures?.draw();
      chapters.keepAround(at.chapter);
      if (at.piece === at.pieces.length - 1) chapters.readAhead(at.chapter + 1);
    }),
  });
  return {
    show: async ({ at: next, from }, way) => {
      const piece = next.pieces[next.piece];
      if (piece === undefined) {
        throw new Error(
          `Chapter ${String(next.chapter)} has no piece ${String(next.piece)}. Count them in \`pieces\`.`,
        );
      }
      at = next;
      await turner.show(piece, from);
      if (way !== undefined) slide.turned(way);
    },
    turn: async (way) => {
      const hasTurned = await turner.turn(way);
      if (hasTurned) slide.turned(way);
      return hasTurned;
    },
    wear: async (next) => {
      if (at !== undefined) await turner.wear(next);
    },
    where: () => at && { at, letter: turner.letter(), isLastPage: turner.isLastPage() },
    close: () => {
      if (at === undefined) return;
      at = undefined;
      pictures?.release();
      turner.close();
    },
  };
}

/**
 * Puts work off until the new page is on the screen, and does it once for all that asked meanwhile. While the window is hidden
 * nothing is painted, so nothing is done.
 */
function planAfterPaint(work: () => void): () => void {
  let isPlanned = false;
  return () => {
    if (isPlanned) return;
    isPlanned = true;
    requestAnimationFrame(() => {
      setTimeout(() => {
        isPlanned = false;
        work();
      });
    });
  };
}
