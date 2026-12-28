// What of the scene moves (opening-scene.tsx), and the few ways in which it does so both when a book opens and when it closes.
import type { FlightTarget } from "../../../shell/motion/index.ts";
import type { Table } from "./set-table.ts";
import { EYE } from "./swing.ts";

/** How strong the lines of the page are, as in opening.css. */
export const LINES_SEEN = 0.16;

const px = (length: number): string => `${length.toFixed(1)}px`;

/** Writes a move for a `transform`. */
export const move = (x: number, y: number): string => `translate(${px(x)}, ${px(y)})`;

/** The cover turns round its spine; it comes towards the reader as it opens. */
export const turnedBy = (degrees: number): string =>
  `perspective(calc(${String(EYE)} * 100cqi)) rotateY(${String(-degrees)}deg)`;

/** Returns the transform of the whole scene that brings the page of the book onto the page in the window. */
export function onPage({ book }: Table, target: FlightTarget): string {
  // As wide or as high as the page, whichever is more, with the spine on its left edge.
  const scale = Math.max(target.width / book.width, target.height / book.height);
  const x = target.left - book.left * scale;
  const y = target.top + (target.height - book.height * scale) / 2 - book.top * scale;
  return `${move(x, y)} scale(${scale.toFixed(4)})`;
}

/** Moves a piece as `Element.animate` does, in place of what moved it before. */
export type Turn = (
  frames: Keyframe[] | PropertyIndexedKeyframes,
  timing: KeyframeAnimationOptions,
) => Animation;

/**
 * Returns the function that moves this piece in one way, each movement in place of the one before it.
 *
 * The browser moves a piece by itself, beside the work of the page, only while one thing moves it in that way. A second movement of the
 * same kind that begins before the first is over, or is told ahead and waits, makes it draw the piece anew in every frame, in step
 * with that work (docs/DECISIONS.md, 2026-12-28). Each movement here says itself where it begins and is seen from its first moment
 * on, so nobody misses the one before it.
 */
export function takingTurns(piece: HTMLElement): Turn {
  let last: Animation | undefined;
  return (frames, timing) => {
    last?.cancel();
    last = piece.animate(frames, timing);
    return last;
  };
}

/** The pieces that move, each as a whole. */
export interface Pieces {
  readonly sky: HTMLElement;
  readonly world: HTMLElement;
  readonly book: HTMLElement;
  readonly lines: HTMLElement;
  readonly shade: HTMLElement;
  readonly turning: HTMLElement;
  readonly front: HTMLElement;
  readonly figure: HTMLElement;
}

/** Finds them in the layer. */
export function findPieces(layer: HTMLElement): Pieces {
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

/** Puts the book and the hedgehog where they belong on the table. */
export function putInPlace({ book, figure }: Pick<Pieces, "book" | "figure">, table: Table): void {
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
