// The place of a reader who scrolls: the sentence at the top of the window.
import { LONG_WAY_BACK } from "../choose-place.ts";
import { nextLetter } from "../frame-text.ts";
import type { PieceInBook } from "../near-chapters.ts";
import type { ReadyPiece } from "../prepare-chapter.ts";
import type { BoxOf } from "./first-below.ts";
import type { RollPiece } from "./roll-piece.ts";

/** A letter in a piece of the book. */
export interface RollPlace {
  readonly at: PieceInBook;
  readonly letter: number;
}

/** The window, in CSS pixels from the beginning of the roll. */
interface SeenWindow {
  readonly top: number;
  readonly height: number;
}

/**
 * Finds the place.
 *
 * @param seen - The pieces that the window shows, from its top.
 * @returns Nothing while no text stands there.
 */
export function findRollPlace(
  seen: readonly RollPiece[],
  { top, height }: SeenWindow,
): RollPlace | undefined {
  for (const { box, standing } of seen) {
    const piece = standing();
    if (piece === undefined) continue;
    const { at, text, boxOf, firstBelow } = piece;
    const line = top - box.offsetTop;
    const first = firstBelow(line);
    const isSeen = first !== undefined && (boxOf(first)?.top ?? 0) < line + height;
    if (isSeen) return { at, letter: sentenceAt(text, boxOf, first, line - height / 2) };
    // A picture that fills the window belongs to the text before it, or he would find himself behind it the next time.
    const isPicture = box.offsetTop + box.offsetHeight >= top + height;
    if (isPicture) return { at, letter: lastBefore(text.text, first) };
  }
  return undefined;
}

/** Returns the beginning of the sentence around a letter, unless it is far away or stands above `highest`. */
function sentenceAt(
  { text, findSentenceStart }: ReadyPiece,
  boxOf: BoxOf,
  letter: number,
  highest: number,
): number {
  const start = nextLetter(text, findSentenceStart(letter));
  const isNear = letter - start <= LONG_WAY_BACK && (boxOf(start)?.top ?? highest) > highest;
  return isNear ? start : letter;
}

/** Returns the last letter before another one, or the first of all. */
function lastBefore(text: string, letter = text.length): number {
  return Math.max(
    nextLetter(text, 0) % Math.max(1, text.length),
    text.slice(0, letter).trimEnd().length - 1,
  );
}
