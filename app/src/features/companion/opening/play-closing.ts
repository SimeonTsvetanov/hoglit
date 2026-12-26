// Plays how a book is put back: the page becomes a book again, the hedgehog shuts it, rolls itself up and bounces home into its boat.
// The browser itself moves everything, as in play-opening.ts. The shelf below can be used all the while.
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
import { poser } from "./poses.ts";
import { setTable, type Table } from "./set-table.ts";
import { goHome, HOME_MS, layBall, rollUp } from "./roll.ts";
import { leapWith, OPEN } from "./swing.ts";

/** In milliseconds from the moment at which the page is left. */
const TURNS = 190;
const SHUT = 540;
const ROLLS = 660;
const FLIES = 640;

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
  const timers = [
    setTimeout(stand, SHUT, "cheers"),
    setTimeout(() => {
      putBack(pieces.book, table, place());
    }, FLIES),
    setTimeout(finish, ROLLS + HOME_MS),
  ];
  function finish(): void {
    stop();
    landAtHome(home);
    onEnd();
  }
  function stop(): void {
    for (const timer of timers) clearTimeout(timer);
    window.removeEventListener("pointerdown", onEnd, true);
    window.removeEventListener("keydown", onEnd, true);
    window.removeEventListener("wheel", onEnd, true);
    setAway(home, false);
  }

  layer.dataset["covered"] = "";
  paintPage(layer, lastSeen.paper);
  putInPlace(pieces, table);
  pieces.front.replaceChildren(cover.cloneNode(true));
  stand("holds");
  leavePage(pieces, table, from);
  shut(pieces, table);
  const ball = layBall(layer, table);
  if (ball) {
    rollUp(ball, pieces.figure, ROLLS);
    goHome(ball, home?.getBoundingClientRect(), ROLLS);
  }
  setAway(home, true);
  // Whoever touches the shelf goes on with something else, and the touch counts there.
  window.addEventListener("pointerdown", onEnd, true);
  window.addEventListener("keydown", onEnd, true);
  window.addEventListener("wheel", onEnd, true); // the cover on the shelf would no longer be where the book flies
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

/** The hedgehog leaps with the cover from the left to the right, and it falls shut. */
function shut({ turning, shade, figure }: Pieces, table: Table): void {
  const way = { delay: TURNS, duration: TURN_MS, easing: TURN, fill: "both" } as const;
  turning.animate({ transform: [turnedBy(OPEN), turnedBy(0)] }, way);
  shade.animate({ opacity: [0, 1] }, way);
  figure.animate(
    leapWith(table)
      .toReversed()
      .map(({ x, y, lean }) => ({ transform: `${move(x, y)} rotate(${(-lean).toFixed(1)}deg)` })),
    way,
  );
}

/** The shut book flies to its cover on the shelf, which is at `place`, and is gone as it lies on it. */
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
      { transform: "none", easing: "ease-in" },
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
