// Plays the opening of a book. The browser itself moves everything, piece by piece as a whole: the same moment the book is unpacked, and
// what a script moved would stand still then. It does so only for a piece that one thing moves in one way at a time, so the hedgehog and
// the cover, which do one thing after another, are moved in turns (pieces.ts, `takingTurns`).
import { paintPage } from "../../../shell/look/index.ts";
import type { Flight, FlightTarget, Lift } from "../../../shell/motion/index.ts";
import { type Curve, written } from "./eased.ts";
import { leapUntil } from "./leap-on.ts";
import {
  findPieces,
  LINES_SEEN,
  move,
  onPage,
  type Pieces,
  putInPlace,
  takingTurns,
  type Turn,
  turnedBy,
} from "./pieces.ts";
import { poser } from "./poses.ts";
import { layBall, rollIn } from "./roll.ts";
import { setTable, type Table } from "./set-table.ts";
import { leapWith, OPEN } from "./swing.ts";

/** In milliseconds from the tap. */
const COVERED = 150;
const COMES = 130;
const HOLDS = 470;
/** In milliseconds from the moment at which the cover begins to turn. */
const CHEERS = 330;
const DIVES = 360;

const FLY_MS = 360;
const HOP_MS = 340;
const TURN_MS = 500;
const DIVE_MS = 330;
const FADE_MS = 130;
/** A book that is not there by then is told of by its screen, and nothing may lie over that. */
const LONGEST_WAIT_MS = 6000;

const LAND = "cubic-bezier(0.25, 0.8, 0.3, 1)";
const TURN: Curve = [0.5, 0.05, 0.35, 1];
const DIVE = "cubic-bezier(0.5, 0, 0.25, 1)";

/** What is on the table, and the two pieces that do one thing after another. */
interface Stage {
  readonly layer: HTMLElement;
  readonly parts: Pieces;
  readonly table: Table;
  readonly figure: Turn;
  readonly cover: Turn;
}

/** Finds the pieces, puts them where they belong, and gives the book its cover. */
function setStage(layer: HTMLElement, cover: Element): Stage {
  const table = setTable({ width: window.innerWidth, height: window.innerHeight });
  const parts = findPieces(layer);
  putInPlace(parts, table);
  parts.front.append(cover.cloneNode(true));
  return {
    layer,
    parts,
    table,
    figure: takingTurns(parts.figure),
    cover: takingTurns(parts.turning),
  };
}

/** Plays it in this element. */
export function playOpening(layer: HTMLElement, lift: Lift): Flight {
  const { cover, place, target = place, onCovered, onEnd } = lift;
  const stage = setStage(layer, cover);
  const { parts, table } = stage;
  const stand = poser(parts.figure);
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const startedAt = performance.now();
  let state: "covering" | "waiting" | "turning" | "over" = "covering";

  const after = (delay: number, act: () => void): void => {
    timers.add(setTimeout(act, delay));
  };
  const end = (): void => {
    if (state === "over") return;
    state = "over";
    for (const timer of timers) clearTimeout(timer);
    window.removeEventListener("pointerdown", hurry, true);
    window.removeEventListener("keydown", hurry, true);
    onEnd();
  };
  const covered = (): void => {
    if (state !== "covering") return;
    state = "waiting";
    layer.dataset["covered"] = "";
    onCovered();
  };
  /** Whoever taps wants to read. The tap reaches the page as well. */
  function hurry(event: Event): void {
    if (event instanceof KeyboardEvent && event.repeat) return;
    covered();
    end();
  }
  const open: NonNullable<Flight["open"]> = (paper) => {
    if (state !== "waiting") return;
    state = "turning";
    paintPage(layer, paper);
    after(Math.max(0, HOLDS - (performance.now() - startedAt)), () => {
      stand("holds");
      turnAndDive(stage, target).addEventListener("finish", end);
      after(CHEERS, () => {
        stand("cheers");
      });
    });
  };

  stand("comes");
  land(parts, { table, place, covered: COVERED });
  bringIn(layer, stage);
  after(COVERED, covered);
  after(HOLDS, () => {
    stand("holds");
    if (state === "waiting") tug(stage);
  });
  after(LONGEST_WAIT_MS, end);
  window.addEventListener("pointerdown", hurry, true);
  window.addEventListener("keydown", hurry, true);
  return { open, end };
}

interface Landing {
  readonly table: Pick<Table, "book">;
  /** Where the cover is on the shelf. */
  readonly place: DOMRect;
  /** How long it takes until the sky lies over the shelf. */
  readonly covered: number;
}

/** The book flies from the shelf in a curve. */
export function land(
  { sky, book }: Pick<Pieces, "sky" | "book">,
  { table, place, covered }: Landing,
): void {
  const from = table.book;
  const size = place.width / from.width;
  const [x, y] = [place.left - from.left, place.top - from.top];
  sky.animate({ opacity: [0, 1] }, { duration: covered, fill: "both" });
  book.animate(
    [
      { transform: `${move(x, y)} scale(${size.toFixed(4)})` },
      {
        transform: `${move(x * 0.3, y * 0.3 - 26)} scale(${(size * 0.3 + 0.74).toFixed(4)}) rotate(-4deg)`,
        offset: 0.6,
      },
      { transform: "none" },
    ],
    { duration: FLY_MS, easing: LAND, fill: "both" },
  );
}

/** The hedgehog comes: on its feet, or as a ball that unrolls here. */
function bringIn(layer: HTMLElement, { parts, table, figure }: Stage): void {
  const ball = layBall(layer, table);
  if (ball) rollIn(ball, parts.figure, { begin: COMES, until: HOLDS });
  else hopIn(figure, table);
}

/** The hedgehog hops in from the side. */
function hopIn(figure: Turn, table: Table): void {
  const { width, height } = table.figure;
  const far = window.innerWidth - table.figure.left;
  figure(
    [
      { transform: `${move(far, height * 0.1)} rotate(14deg)`, easing: "ease-out" },
      {
        transform: `${move(width * 0.3, -height * 0.34)} rotate(5deg)`,
        offset: 0.55,
        easing: "ease-in",
      },
      { transform: "scale(1.07, 0.9)", offset: 0.85, easing: "ease-out" },
      { transform: "none" },
    ],
    { delay: COMES, duration: HOP_MS, fill: "both" },
  );
}

/** While the book is not there yet, it pulls at the cover, which gives way a little. */
function tug({ figure, cover }: Stage): void {
  const often = { duration: 900, iterations: Infinity, easing: "ease-in-out" };
  figure(
    {
      transform: ["none", "translateX(-3%) rotate(-5deg)", "none", "none"],
      offset: [0, 0.3, 0.6, 1],
    },
    often,
  );
  cover(
    { transform: [turnedBy(0), turnedBy(9), turnedBy(0), turnedBy(0)], offset: [0, 0.3, 0.6, 1] },
    often,
  );
}

/**
 * The cover turns with the hedgehog at its edge, before it lies the page comes nearer until it is the page in the window, and then
 * what lay over the real page goes. All of that is told to the browser at once, with the moment at which each part begins: the page
 * is drawn just then, and a part that waited for a turn of the script would fall out of step with the others.
 *
 * @returns The last of these movements, for whoever waits for its end.
 */
function turnAndDive(
  { layer, parts, table, figure, cover }: Stage,
  target: FlightTarget,
): Animation {
  const turn = { duration: TURN_MS, easing: written(TURN), fill: "forwards" } as const;
  cover({ transform: [turnedBy(0), turnedBy(OPEN)] }, turn);
  parts.shade.animate({ opacity: [1, 0] }, turn);
  figure(leapAndDive(table), { duration: DIVES + DIVE_MS, fill: "forwards" });
  const dive = { delay: DIVES, duration: DIVE_MS, easing: DIVE, fill: "forwards" } as const;
  parts.world.animate({ transform: ["none", onPage(table, target)] }, dive);
  // The words that come have to stand on an empty page, and nobody in front of them.
  parts.lines.animate({ opacity: [LINES_SEEN, 0] }, { ...dive, duration: DIVE_MS * 0.7 });
  return layer.animate(
    { opacity: [1, 0] },
    { delay: DIVES + DIVE_MS - FADE_MS / 2, duration: FADE_MS, fill: "forwards" },
  );
}

/**
 * Lists the way of the hedgehog from the first moment of the turn: it leaps along with the edge of the cover, and when the page comes
 * nearer it lets go and dives out of the way. One movement, because the dive begins before the leap is over, and two that move it
 * at the same time are one too many for the browser. So the leap is written out with its easing, as far as it gets (leap-on.ts).
 */
function leapAndDive(table: Table): Keyframe[] {
  const whole = DIVES + DIVE_MS;
  const leap = leapWith(table);
  const { x: from = 0, y: height = 0 } = leap.at(-1) ?? {};
  const [away, down] = [from - table.figure.width * 0.45, table.figure.height * 0.7];
  return [
    ...leapUntil(leap, { duration: TURN_MS, curve: TURN, until: DIVES }).map(
      ({ part, x, y, lean }) => ({
        offset: (part * DIVES) / whole,
        transform: `${move(x, y)} rotate(${lean.toFixed(2)}deg)`,
      }),
    ),
    // It dives from where the leap would end, wherever it is on it by then.
    { offset: DIVES / whole, transform: `${move(from, height)} rotate(0deg)`, easing: "ease-in" },
    { offset: 1, transform: `${move(away, down)} rotate(-16deg)` },
  ];
}
