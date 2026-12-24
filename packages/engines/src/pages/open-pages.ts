// Opens a book: puts its chapters, piece by piece, into the pages, and leads each turn to the right one.
import type { OpenPages, PagesOptions, PagesShown, Result, TurnWay } from "@app/core/contracts";
import "../vendor/foliate-js/paginator.js"; // makes the element <foliate-paginator> known
import type { Paginator } from "../vendor/foliate-js/paginator.js";
import {
  createNearChapters,
  findPieceBeside,
  isLastPiece,
  type NearChapters,
  type PieceInBook,
} from "./near-chapters.ts";
import { createNearPictures, type NearPictures } from "./near-pictures.ts";
import { createPageTurner } from "./page-turner.ts";
import { passOnInput } from "./pass-on-input.ts";
import { prepareChapter } from "./prepare-chapter.ts";

/** What of `PagesShown` is built. W1-23 adds the place; then this type goes. */
export type ShownSoFar = Pick<PagesShown, "isEnd">;

/** What of `OpenPages` is built. `shown`, `goTo` and `wear` come with W1-23; then this type goes. */
export interface PagesSoFar extends Pick<OpenPages, "close"> {
  /** As in `OpenPages`. The pages keep the order of the turns that are asked for, also while a chapter is on its way. */
  readonly turn: (to: TurnWay) => Promise<Result<ShownSoFar>>;
}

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
 * Shows the chapter of `options.place`, or the first one, from its beginning. Resolves when its text can be read; its pictures
 * follow. When `host` leaves the page before that, it resolves too, and the pages are closed already.
 *
 * @returns The failure of the publication when it cannot give the chapter. Then `host` was not touched.
 */
export async function openPages(
  options: PagesOptions<HTMLElement>,
  { prepare, createPaginator }: Walls = WALLS,
): Promise<Result<PagesSoFar>> {
  const chapters = createNearChapters(options.publication, prepare);
  const chapter = options.place?.chapter ?? 0;
  const loaded = await chapters.get(chapter);
  if (!loaded.ok) return loaded;

  const paginator = createPaginator();
  const viewer = createPieceViewer(options, paginator, chapters);
  const showing = viewer.show({ chapter, pieces: loaded.value, piece: 0 }, "start");
  if (!(await isShownOnPage(showing, paginator))) viewer.close();
  return { ok: true, value: { turn: createTurns(viewer, chapters), close: viewer.close } };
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

/** Shows one piece at a time, with all that belongs to it. */
interface PieceViewer {
  readonly show: (next: PieceInBook, from: "start" | "end") => Promise<void>;
  /** Turns inside the piece. Returns false when it ends there. */
  readonly turn: (way: TurnWay) => Promise<boolean>;
  /** Tells where the reader is, or nothing once it is closed. */
  readonly where: () => { readonly at: PieceInBook; readonly isLastPage: boolean } | undefined;
  readonly close: () => void;
}

function createPieceViewer(
  { host, publication, dress, onTap }: PagesOptions<HTMLElement>,
  paginator: Paginator,
  chapters: NearChapters,
): PieceViewer {
  let at: PieceInBook | undefined;
  let pictures: NearPictures | undefined;
  const turner = createPageTurner({
    host,
    paginator,
    columnCount: dress.columns.count,
    onFrame: passOnInput({ paginator, host, onTap }),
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
    show: async (next, from) => {
      const piece = next.pieces[next.piece];
      if (piece === undefined) {
        throw new Error(
          `Chapter ${String(next.chapter)} has no piece ${String(next.piece)}. Count them in \`pieces\`.`,
        );
      }
      at = next;
      await turner.show(piece, from);
    },
    turn: turner.turn,
    where: () => at && { at, isLastPage: turner.isLastPage() },
    close: () => {
      if (at === undefined) return;
      at = undefined;
      pictures?.release();
      turner.close();
    },
  };
}

/** Makes the turns, one after another: each one begins where the one before has led, however fast they are asked for. */
function createTurns(viewer: PieceViewer, chapters: NearChapters): PagesSoFar["turn"] {
  /** What the last turn has led to, for one that is still waiting when the pages are closed. */
  let shown: ShownSoFar = { isEnd: false };
  const turnOnce = async (way: TurnWay): Promise<Result<ShownSoFar>> => {
    const from = viewer.where();
    if (from !== undefined && !(await viewer.turn(way))) {
      const beside = await findPieceBeside(from.at, way, chapters);
      if (!beside.ok) return beside;
      const isOpen = viewer.where() !== undefined;
      if (beside.value !== undefined && isOpen) {
        await viewer.show(beside.value, way === "forward" ? "start" : "end");
      }
    }
    const now = viewer.where();
    if (now !== undefined) shown = { isEnd: now.isLastPage && isLastPiece(now.at, chapters) };
    return { ok: true, value: shown };
  };

  let before: Promise<unknown> = Promise.resolve();
  return (way) => {
    const turned = before
      .then(() => turnOnce(way))
      .catch((error: unknown): Result<ShownSoFar> => {
        if (viewer.where() !== undefined) throw error;
        return { ok: true, value: shown }; // because closing pulls the pages away under a turn, and nobody waits for it any more
      });
    before = turned.catch(() => undefined); // because a mistake of ours in one turn is told to its caller, and stops no other
    return turned;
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
