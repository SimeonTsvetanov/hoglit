// Leads the reader through the book: each turn, jump and change of the dress to the right piece, and one after another.
import type {
  Locator,
  OpenPages,
  PageDress,
  PagesShown,
  PlaceStart,
  Result,
  TurnWay,
} from "@app/core/contracts";
import { findOpening, type Opening, writePlace } from "./book-places.ts";
import { findPieceBeside, type NearChapters, type PieceInBook } from "./near-chapters.ts";

/** Shows one piece at a time, with all that belongs to it. */
export interface PieceViewer {
  /** `way`: a turn has led there, and not a jump. */
  readonly show: (opening: Opening, way?: TurnWay) => Promise<void>;
  /** Turns inside the piece. Gives false when it ends there. */
  readonly turn: (way: TurnWay) => Promise<Result<boolean>>;
  readonly wear: (dress: PageDress) => Promise<void>;
  /**
   * Tells where the reader is, or nothing once it is closed. `letter` is his place in the text of the piece, and `isEnd` says that the
   * end of the book is seen.
   */
  readonly where: () =>
    { readonly at: PieceInBook; readonly letter: number; readonly isEnd: boolean } | undefined;
  readonly close: () => void;
}

/** The answer of a move that did not fail, also when there was nothing to do. */
const DONE: Result<undefined> = { ok: true, value: undefined };

/**
 * Moves the reader and changes the dress, one after another: each begins where the one before has led, however fast they are
 * asked for.
 */
export function createMoves(
  viewer: PieceViewer,
  chapters: NearChapters,
  first: Opening,
): Pick<OpenPages, "shown" | "turn" | "goTo" | "wear"> {
  const { shown, bring } = createTeller(viewer, first);
  const turnOnce = async (way: TurnWay): Promise<Result<unknown>> => {
    const now = viewer.where();
    if (now === undefined) return DONE;
    const turned = await viewer.turn(way);
    if (!turned.ok || turned.value) return turned;
    const beside = await findPieceBeside(now.at, way, chapters);
    if (!beside.ok) return beside;
    const isOpen = viewer.where() !== undefined;
    if (beside.value !== undefined && isOpen) {
      await bring({ at: beside.value, from: way === "forward" ? "start" : "end" }, way);
    }
    return DONE;
  };
  const goOnce = async (place: Locator, begin?: PlaceStart): Promise<Result<unknown>> => {
    const opening = await findOpening(place, chapters, begin);
    if (!opening.ok) return opening;
    if (viewer.where() !== undefined) await bring(opening.value);
    return DONE;
  };

  let before: Promise<unknown> = Promise.resolve();
  const inOrder = (move: () => Promise<Result<unknown>>): Promise<Result<PagesShown>> => {
    const moved = before
      .then(move)
      .catch((error: unknown) => {
        if (viewer.where() !== undefined) throw error;
        return DONE; // because closing pulls the pages away under a move, and nobody waits for it any more
      })
      .then((done): Result<PagesShown> => (done.ok ? { ok: true, value: shown() } : done));
    before = moved.catch(() => undefined); // because a mistake of ours in one move is told to its caller, and stops no other
    return moved;
  };
  return {
    shown,
    turn: (way) => inOrder(() => turnOnce(way)),
    goTo: (place, begin) => inOrder(() => goOnce(place, begin)),
    wear: async (dress) => {
      await inOrder(async () => {
        await viewer.wear(dress);
        return DONE;
      });
    },
  };
}

/** Tells where the reader is, also while another piece is brought into the pages. */
function createTeller(
  viewer: PieceViewer,
  { at: firstPiece, from }: Opening,
): Pick<OpenPages, "shown"> & { readonly bring: PieceViewer["show"] } {
  /** What stood on the pages when somebody last asked: the answer once they are closed, and while a piece is on its way. */
  let last: PagesShown = {
    place: writePlace(firstPiece, typeof from === "number" ? from : 0),
    isEnd: false,
  };
  /** Whether a piece is on its way into the pages. Until it stands there, nobody knows where in it the reader is. */
  let isArriving = false;
  const shown = (): PagesShown => {
    const now = isArriving ? undefined : viewer.where();
    if (now !== undefined) {
      last = { place: writePlace(now.at, now.letter), isEnd: now.isEnd };
    }
    return last;
  };

  const bring: PieceViewer["show"] = async (opening, way) => {
    shown(); // keeps where the reader still is: the answer until the piece stands on the pages
    isArriving = true;
    try {
      await viewer.show(opening, way);
    } finally {
      isArriving = false;
    }
  };
  return { shown, bring };
}
