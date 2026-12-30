// Which letter of a piece is the first below a line. Asked each time a roll rests, so it halves the text instead of walking through it.
import { firstBox, letterAt, nextLetter } from "../frame-text.ts";

/** Where a letter stands in its frame, or nothing when it is not drawn. */
export type BoxOf = (offset: number) => DOMRect | undefined;

/** So many letters are asked for one that is drawn: a book can hide some, such as the numbers of its printed pages. */
const TRIES = 200;

/** Returns where the letters of a body stand. */
export const boxesIn =
  (body: Element): BoxOf =>
  (offset) => {
    const letter = letterAt(body, offset);
    return letter && firstBox(letter);
  };

/**
 * Finds the first letter whose line is seen by more than half below `line`.
 *
 * @returns Nothing when all of the text stands above it.
 */
export function findFirstBelow(text: string, boxOf: BoxOf, line: number): number | undefined {
  const isBelow = ({ top, bottom }: DOMRect): boolean => (top + bottom) / 2 > line;
  let [from, to] = [0, text.length];
  let found: number | undefined;
  while (from < to) {
    const middle = Math.floor((from + to) / 2);
    const drawn = findDrawn(text, boxOf, middle, to);
    if (drawn !== undefined && !isBelow(drawn.box)) {
      from = drawn.offset + 1;
      continue;
    }
    if (drawn !== undefined) found = drawn.offset;
    to = middle;
  }
  return found;
}

/** Finds the first letter from `start` on that is drawn. */
function findDrawn(
  text: string,
  boxOf: BoxOf,
  start: number,
  end: number,
): { readonly offset: number; readonly box: DOMRect } | undefined {
  let offset = nextLetter(text, start);
  for (let tries = 0; offset < end && tries < TRIES; tries += 1) {
    const box = boxOf(offset);
    if (box !== undefined) return { offset, box };
    offset = nextLetter(text, offset + 1);
  }
  return undefined;
}
