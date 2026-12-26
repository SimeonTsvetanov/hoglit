// Plays how a book is put back: the page becomes a book again, the hedgehog shuts it, rolls itself up and bounces home into its boat.
// The browser itself moves everything, as in play-opening.ts. The shelf below can be used all the while.
import { paintPage } from "../../../shell/look/index.ts";
import type { Landing } from "../../../shell/motion/index.ts";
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
const HELLO_MS = 280;

const SHRINK = "cubic-bezier(0.25, 0.6, 0.2, 1)";
const TURN = "cubic-bezier(0.5, 0, 0.6, 1)";

/** Where the hedgehog is at home: its picture in the boat on the shelf (../ui/hero.tsx). */
const AT_HOME = '.companion-hero[data-place="shelf"] .companion-hero-hedgehog';

/**
 * Plays it in this element.
 *
 * @returns The function that ends it at once, wherever it is, and leaves everything on the shelf as it was.
 */
export function playClosing(
  layer: HTMLElement,
  landing: Omit<Landing, "onEnd">,
  onEnd: () => void,
): () => void {
  const table = setTable({ width: window.innerWidth, height: window.innerHeight });
  const pieces = findPieces(layer);
  const stand = poser(pieces.figure);
  const home = document.querySelector<HTMLElement>(AT_HOME);
  const timers = [setTimeout(stand, SHUT, "cheers"), setTimeout(finish, ROLLS + HOME_MS)];
  function finish(): void {
    stop();
    // The one in the boat has just landed there.
    home?.animate(
      { transform: ["scale(1.12, 0.8)", "scale(0.96, 1.06)", "none"] },
      { duration: HELLO_MS, easing: "ease-out" },
    );
    onEnd();
  }
  function stop(): void {
    for (const timer of timers) clearTimeout(timer);
    window.removeEventListener("pointerdown", onEnd, true);
    window.removeEventListener("keydown", onEnd, true);
    window.removeEventListener("wheel", onEnd, true);
    home?.style.removeProperty("visibility");
  }

  layer.dataset["covered"] = "";
  paintPage(layer, landing.paper);
  putInPlace(pieces, table);
  pieces.front.replaceChildren(landing.cover.cloneNode(true));
  stand("holds");
  leavePage(pieces, table, landing);
  shut(pieces, table);
  putBack(pieces, table, landing.cover.getBoundingClientRect());
  const ball = layBall(layer, table);
  if (ball) {
    rollUp(ball, pieces.figure, ROLLS);
    goHome(ball, home?.getBoundingClientRect(), ROLLS);
  }
  home?.style.setProperty("visibility", "hidden"); // it is on its way
  // Whoever touches the shelf goes on with something else, and the touch counts there.
  window.addEventListener("pointerdown", onEnd, true);
  window.addEventListener("keydown", onEnd, true);
  window.addEventListener("wheel", onEnd, true); // the cover on the shelf would no longer be where the book flies
  return stop;
}

/** The page in the window gets smaller until it is the page of a book on the table. */
function leavePage(
  { sky, world, lines }: Pieces,
  table: Table,
  { from }: Pick<Landing, "from">,
): void {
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

/** The shut book flies to its cover on the shelf, and is gone as it lies on it. */
function putBack({ book }: Pieces, { book: from }: Table, place: DOMRect): void {
  const size = place.width / from.width;
  const [x, y] = [place.left - from.left, place.top - from.top];
  const way = { delay: FLIES, duration: FLY_MS, fill: "forwards" } as const;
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
