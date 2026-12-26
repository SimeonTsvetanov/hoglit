// Plays the opening of a book. The browser itself moves everything, piece by piece as a whole: the same moment the book is unpacked, and
// what a script moved would stand still then.
import { paintPage } from "../../../shell/look/index.ts";
import type { Flight, Lift } from "../../../shell/motion/index.ts";
import { poser } from "./poses.ts";
import { setTable, type Table } from "./set-table.ts";
import { EYE, leapWith, OPEN } from "./swing.ts";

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
const TURN = "cubic-bezier(0.5, 0.05, 0.35, 1)";
const DIVE = "cubic-bezier(0.5, 0, 0.25, 1)";

/** How strong the lines of the page are, as in opening.css. */
const LINES_SEEN = 0.16;

const px = (length: number): string => `${length.toFixed(1)}px`;
const move = (x: number, y: number): string => `translate(${px(x)}, ${px(y)})`;

/** Plays it in this element. */
export function playOpening(layer: HTMLElement, lift: Lift): Flight {
  const { cover, place, target, onCovered, onEnd } = lift;
  const table = setTable({ width: window.innerWidth, height: window.innerHeight });
  const parts = findPieces(layer);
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
  const open: Flight["open"] = (paper) => {
    if (state !== "waiting") return;
    state = "turning";
    paintPage(layer, paper);
    after(Math.max(0, HOLDS - (performance.now() - startedAt)), () => {
      stand("holds");
      turn(parts, table);
      after(CHEERS, () => {
        stand("cheers");
      });
      after(DIVES, () => {
        dive(parts, layer, { table, target }).addEventListener("finish", end);
      });
    });
  };

  putInPlace(parts, table);
  parts.front.append(cover.cloneNode(true));
  stand("comes");
  land(parts, { table, place });
  after(COVERED, covered);
  after(HOLDS, () => {
    stand("holds");
    if (state === "waiting") tug(parts);
  });
  after(LONGEST_WAIT_MS, end);
  window.addEventListener("pointerdown", hurry, true);
  window.addEventListener("keydown", hurry, true);
  return { open, end };
}

/** The pieces that move, each as a whole. */
interface Pieces {
  readonly sky: HTMLElement;
  readonly world: HTMLElement;
  readonly book: HTMLElement;
  readonly lines: HTMLElement;
  readonly shade: HTMLElement;
  readonly turning: HTMLElement;
  readonly front: HTMLElement;
  readonly figure: HTMLElement;
}

function findPieces(layer: HTMLElement): Pieces {
  const find = (selector: string): HTMLElement => {
    const piece = layer.querySelector<HTMLElement>(selector);
    if (piece === null) throw new Error(`opening-scene.tsx draws no ${selector}: add it there.`);
    return piece;
  };
  return {
    sky: find(".opening-sky"),
    world: find(".opening-world"),
    book: find(".opening-book"),
    lines: find(".opening-lines"),
    shade: find(".opening-shade"),
    turning: find(".opening-cover"),
    front: find(".opening-front"),
    figure: find(".opening-figure"),
  };
}

function putInPlace({ book, figure }: Pieces, table: Table): void {
  for (const [piece, { left, top, width, height }] of [
    [book, table.book],
    [figure, table.figure],
  ] as const) {
    Object.assign(piece.style, {
      left: px(left),
      top: px(top),
      width: px(width),
      height: px(height),
    });
  }
}

/** The book flies from the shelf in a curve, and the hedgehog hops in from the side. */
function land(
  { sky, book, figure }: Pieces,
  { table, place }: { readonly table: Table; readonly place: DOMRect },
): void {
  const from = table.book;
  const size = place.width / from.width;
  const [x, y] = [place.left - from.left, place.top - from.top];
  sky.animate({ opacity: [0, 1] }, { duration: COVERED, fill: "both" });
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
  const { width, height } = table.figure;
  const far = window.innerWidth - table.figure.left;
  figure.animate(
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
function tug({ figure, turning }: Pieces): void {
  const often = { duration: 900, iterations: Infinity, easing: "ease-in-out" };
  figure.animate(
    {
      transform: ["none", "translateX(-3%) rotate(-5deg)", "none", "none"],
      offset: [0, 0.3, 0.6, 1],
    },
    often,
  );
  turning.animate(
    { transform: [turnedBy(0), turnedBy(9), turnedBy(0), turnedBy(0)], offset: [0, 0.3, 0.6, 1] },
    often,
  );
}

/** The cover turns round its spine; it comes towards the reader as it opens. */
const turnedBy = (degrees: number): string =>
  `perspective(calc(${String(EYE)} * 100cqi)) rotateY(${String(-degrees)}deg)`;

function turn({ figure, turning, shade }: Pieces, table: Table): void {
  const way = { duration: TURN_MS, easing: TURN, fill: "forwards" } as const;
  turning.animate({ transform: [turnedBy(0), turnedBy(OPEN)] }, way);
  shade.animate({ opacity: [1, 0] }, way);
  figure.animate(
    leapWith(table).map(({ x, y, lean }) => ({
      transform: `${move(x, y)} rotate(${lean.toFixed(1)}deg)`,
    })),
    way,
  );
}

/** The page comes nearer until it is the page in the window, and what lay over the real one goes. */
function dive(
  { world, lines, figure }: Pieces,
  layer: HTMLElement,
  { table, target }: { readonly table: Table; readonly target: Lift["target"] },
): Animation {
  const { book } = table;
  // As wide or as high as the page, whichever is more, with the spine on its left edge.
  const scale = Math.max(target.width / book.width, target.height / book.height);
  const x = target.left - book.left * scale;
  const y = target.top + (target.height - book.height * scale) / 2 - book.top * scale;
  const way = { duration: DIVE_MS, easing: DIVE, fill: "forwards" } as const;
  world.animate({ transform: ["none", `${move(x, y)} scale(${scale.toFixed(4)})`] }, way);
  // The words that come have to stand on an empty page, and nobody in front of them.
  lines.animate({ opacity: [LINES_SEEN, 0] }, { ...way, duration: DIVE_MS * 0.7 });
  const { x: from = 0, y: height = 0 } = leapWith(table).at(-1) ?? {};
  const [away, down] = [from - table.figure.width * 0.45, table.figure.height * 0.7];
  figure.animate(
    { transform: [`${move(from, height)} rotate(0deg)`, `${move(away, down)} rotate(-16deg)`] },
    { ...way, easing: "ease-in" },
  );
  return layer.animate(
    { opacity: [1, 0] },
    { delay: DIVE_MS - FADE_MS / 2, duration: FADE_MS, fill: "forwards" },
  );
}
