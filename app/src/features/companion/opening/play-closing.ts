// Plays how a book is put back: the page becomes a book again, the hedgehog shuts it, rolls itself up and bounces home into its boat. One
// that was read to its end is held up before that.
// The browser itself moves everything, as in play-opening.ts: one piece in one way by one movement at a time. The shelf below can be
// used all the while.
import { liftTrophy, TROPHY_MS } from "../feasts/trophy.ts";
import { takeFinished } from "../feasts/finished-now.ts";
import { paintPage, type ShownColour } from "../../../shell/look/index.ts";
import type { FlightTarget } from "../../../shell/motion/index.ts";
import { findAtHome, landAtHome, setAway } from "./at-home.ts";
import {
  findPieces,
  LINES_SEEN,
  move,
  onPage,
  type Pieces,
  putInPlace,
  turnedBy,
} from "./pieces.ts";
import { createCues } from "./cues.ts";
import { poser } from "./poses.ts";
import { setTable, type Table } from "./set-table.ts";
import { goHome, HOME_MS, layBall, rollUp } from "./roll.ts";
import { leapWith, OPEN } from "./swing.ts";

/** In milliseconds from the moment at which the page is left. */
const TURNS = 190;
const SHUT = 540;
const ROLLS = 680;
const FLIES = 660;

const SHRINK_MS = 300;
const TURN_MS = SHUT - TURNS;
const FLY_MS = 380;

const SHRINK = "cubic-bezier(0.25, 0.6, 0.2, 1)";
const TURN = "cubic-bezier(0.5, 0, 0.6, 1)";

/** A text that was closed just now. */
export interface ClosedPage {
  /** Its cover on the shelf. */
  readonly cover: Element;
  /** Returns where that is now. */
  readonly place: () => DOMRect;
  /** Where its page was. */
  readonly from: FlightTarget;
  /** The colour that the page had. */
  readonly lastSeen: { readonly paper: ShownColour };
}

/**
 * Plays it in this element.
 *
 * @returns The function that ends it at once, wherever it is, and leaves everything on the shelf as it was.
 */
export function playClosing(
  layer: HTMLElement,
  { cover, place, from, lastSeen }: ClosedPage,
  onEnd: () => void,
): () => void {
  const table = setTable({ width: window.innerWidth, height: window.innerHeight });
  const pieces = findPieces(layer);
  const stand = poser(pieces.figure);
  const home = findAtHome();
  const cues = createCues();
  const stop = (): void => {
    cues.end();
    setAway(home, false);
  };

  layer.dataset["covered"] = "";
  paintPage(layer, lastSeen.paper);
  putInPlace(pieces, table);
  pieces.front.replaceChildren(cover.cloneNode(true));
  stand("holds");
  leavePage(pieces, table, from);
  const leapt = shut(pieces, table);
  setAway(home, true);
  cues.after(SHUT, () => {
    stand("cheers");
    // Asked only now: a book of one page tells that it was read as it is closed.
    const isTrophy = takeFinished();
    // By the clock the leap is over, but the browser may be a frame behind, and the next leap needs the hedgehog to itself.
    if (isTrophy) leapt.cancel();
    const figure = isTrophy ? liftTrophy(layer, { ...pieces, table }) : table.figure;
    const rest = (isTrophy ? TROPHY_MS : 0) - SHUT;
    const ball = layBall(layer, { figure });
    if (ball) {
      rollUp(ball, pieces.figure, ROLLS + rest);
      goHome(ball, home?.getBoundingClientRect(), ROLLS + rest);
    }
    cues.after(FLIES + rest, () => {
      putBack(pieces.book, table, place());
    });
    cues.after(ROLLS + rest + HOME_MS, () => {
      stop();
      landAtHome(home);
      onEnd();
    });
  });
  // Whoever touches the shelf goes on with something else, and the touch counts there. The cover on the shelf would also no longer be
  // where the book flies once the shelf has scrolled.
  for (const touch of ["pointerdown", "keydown", "wheel"]) {
    window.addEventListener(touch, onEnd, { capture: true, signal: cues.signal });
  }
  return stop;
}

/** The page in the window gets smaller until it is the page of a book on the table. */
function leavePage({ sky, world, lines }: Pieces, table: Table, from: FlightTarget): void {
  sky.animate({ opacity: [1, 0] }, { duration: SHRINK_MS, fill: "both", easing: "ease-in" });
  world.animate(
    { transform: [onPage(table, from), "none"] },
    { duration: SHRINK_MS, easing: SHRINK, fill: "both" },
  );
  lines.animate({ opacity: [0, LINES_SEEN] }, { duration: SHRINK_MS, fill: "both" });
}

/** The hedgehog leaps with the cover from the left to the right, and it falls shut. Returns its leap. */
function shut({ turning, shade, figure }: Pieces, table: Table): Animation {
  const way = { delay: TURNS, duration: TURN_MS, easing: TURN, fill: "both" } as const;
  turning.animate({ transform: [turnedBy(OPEN), turnedBy(0)] }, way);
  shade.animate({ opacity: [0, 1] }, way);
  return figure.animate(
    leapWith(table)
      .toReversed()
      .map(({ x, y, lean }) => ({ transform: `${move(x, y)} rotate(${(-lean).toFixed(1)}deg)` })),
    way,
  );
}

/**
 * The shut book flies to its cover on the shelf, which is at `place`, and is gone as it lies on it.
 *
 * It begins wherever the book is held. That is read and written into the flight: the browser moves the book by itself only when the
 * flight says where it begins, and not when it has to ask what moved the book before (docs/DECISIONS.md, 2026-12-28).
 */
export function putBack(
  book: HTMLElement,
  { book: from }: Pick<Table, "book">,
  place: DOMRect,
): void {
  const size = place.width / from.width;
  const [x, y] = [place.left - from.left, place.top - from.top];
  const way = { duration: FLY_MS, fill: "forwards" } as const;
  book.animate(
    [
      { transform: getComputedStyle(book).transform, easing: "ease-in", offset: 0 },
      {
        transform: `${move(x * 0.45, y * 0.45 - 24)} scale(${(size * 0.45 + 0.55).toFixed(4)}) rotate(-4deg)`,
        offset: 0.45,
        easing: "ease-out",
      },
      { transform: `${move(x, y)} scale(${size.toFixed(4)})` },
    ],
    way,
  );
  book.animate({ opacity: [1, 1, 0], offset: [0, 0.85, 1] }, way);
}
