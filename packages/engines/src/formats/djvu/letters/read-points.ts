// The points of a letter, one after the other from the top. What the coder expects depends on the points that are known already: those
// above it and on its left, and in a letter that is a little different from an earlier one also the same points of that one.
import type { ZpDecoder } from "../coder/zp-decoder.ts";
import { createShape, layOver, type Shape } from "./shape.ts";

/** How many kinds of neighbourhoods there are: 10 points, or 11 with an earlier letter. */
export const [NEIGHBOURS, NEIGHBOURS_OF_TWO] = [1 << 10, 1 << 11];

/** Reads a letter that is like none before it. */
export function readPoints(coder: ZpDecoder, states: Uint8Array, shape: Shape): void {
  const { points, step, width, height } = shape;
  for (let row = height - 1; row >= 0; row -= 1) {
    const begin = shape.begin + row * step;
    const above = begin + step;
    const higher = above + step;
    let far = (points[higher] ?? 0) | 0;
    let near = ((points[above] ?? 0) << 1) | (points[above + 1] ?? 0);
    let left = 0;
    for (let column = 0; column < width; column += 1) {
      far = ((far << 1) & 7) | (points[higher + column + 1] ?? 0);
      near = ((near << 1) & 31) | (points[above + column + 2] ?? 0);
      const point = coder.decide(states, (far << 7) | (near << 2) | left);
      points[begin + column] = point;
      left = ((left << 1) & 3) | point;
    }
  }
}

/** Reads a letter that is nearly an earlier one. They lie with their middles on each other. */
export function refinePoints(
  coder: ZpDecoder,
  states: Uint8Array,
  shape: Shape,
  earlier: Shape,
): void {
  const model = createShape(shape.width, shape.height);
  layOver(earlier, model, {
    left: middleOf(shape.width) - middleOf(earlier.width),
    bottom: middleOf(shape.height) - middleOf(earlier.height),
  });
  const { points, step, width, height } = shape;
  const known = model.points;
  for (let row = height - 1; row >= 0; row -= 1) {
    const begin = shape.begin + row * step;
    let above = points[begin + step] ?? 0;
    let same = ((known[begin - 1] ?? 0) << 1) | (known[begin] ?? 0);
    let below = ((known[begin - step - 1] ?? 0) << 1) | (known[begin - step] ?? 0);
    let left = 0;
    for (let at = begin; at < begin + width; at += 1) {
      above = ((above << 1) & 7) | (points[at + step + 1] ?? 0);
      same = ((same << 1) & 7) | (known[at + 1] ?? 0);
      below = ((below << 1) & 7) | (known[at - step + 1] ?? 0);
      const two = (same << 3) | below;
      left = coder.decide(
        states,
        (above << 8) | (left << 7) | ((known[at + step] ?? 0) << 6) | two,
      );
      points[at] = left;
    }
  }
}

const middleOf = (size: number): number => Math.floor((size - 1) / 2);
