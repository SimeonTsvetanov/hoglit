// The cover as it turns round its spine, and how the hedgehog leaps along with its edge. Only numbers.
import type { Table } from "./set-table.ts";

/** How far a cover turns until it lies there. */
export const OPEN = 180;
/** In widths of the book: from so far the eye looks at it. */
export const EYE = 4;
/** In how many straight pieces the leap is drawn. */
const PIECES = 14;
/** How far from the left edge of the window the hedgehog stays, by its size: there it is seen to the end. */
const LEAST_LEFT = -0.12;

/** How the hedgehog stands at one moment, from its place at the closed book. */
export interface Step {
  readonly x: number;
  readonly y: number;
  readonly lean: number;
}

/** Returns where the open edge of a cover of the width 1 is seen, from its spine to the right, turned by so many degrees. */
export function edgeAt(degrees: number): number {
  const angle = (degrees * Math.PI) / 180;
  return (Math.cos(angle) * EYE) / (EYE - Math.sin(angle));
}

/** Lists the steps of the leap, evenly over the turn of the cover: with the same easing both move together. */
export function leapWith({ book, figure }: Table): readonly Step[] {
  const farthest = Math.max(-1.35 * book.width, figure.width * LEAST_LEFT - figure.left);
  return Array.from({ length: PIECES + 1 }, (_, at) => {
    const part = at / PIECES;
    const up = Math.sin(Math.PI * part);
    return {
      // At first the edge comes nearer and is seen farther right: the hedgehog does not step back for that.
      x: Math.max(farthest, Math.min(0, (edgeAt(part * OPEN) - 1) * book.width * 0.9)),
      y: -up * figure.height * 0.42,
      lean: -Math.sin(Math.PI * 2 * part) * 9,
    };
  });
}
