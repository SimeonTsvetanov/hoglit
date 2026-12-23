// Finds the words around a place when some of them have changed.
import type { Locator } from "../contracts/index.ts";
import { type Fit, fitWords } from "./fit-words.ts";
import { nearestIndexOf } from "./nearest-index-of.ts";

/**
 * The words are looked for in snippets of so many characters, about three words each. It is a number to tune: a shorter
 * snippet stands in many places, and of longer ones too few are still whole when some words have changed.
 */
const SNIPPET = 20;

/**
 * How much more of the text is compared on each side, because the count can be a little wrong and words can have become
 * longer. More room costs time.
 */
const ROOM = 40;

/**
 * The largest share of the letters that may be different. Measured on 2026-12-23 with some thousand pairs of spots in the
 * sample texts: unrelated ones differ in 47 of 100 letters or more, and at the end of a chapter, where words stand on one
 * side only, in 40. The limit is lower, because most spots that are compared share a snippet and are not quite unrelated.
 */
const MOST_DIFFERENT = 0.3;

/** With at most so many letters in front of its changed first words a chapter still begins at 0: a new title, no new text. */
const STILL_BEGINNING = 40;

/** Returns the way in which the words fit the text around one offset, or `undefined` when they are too different from it. */
function fitAt(text: string, around: Locator["around"], start: number): Fit | undefined {
  const { length } = around.before + around.after;
  const from = Math.max(0, start - ROOM);
  const { differences, place } = fitWords(text.slice(from, start + length + ROOM), around);
  if (differences > length * MOST_DIFFERENT) return undefined;
  // Without words in front, nothing tells new letters ahead of the place from a first word that has changed. The beginning
  // of a chapter then stays its beginning.
  const isStillBeginning = around.before === "" && from + place <= STILL_BEGINNING;
  return { differences, place: isStillBeginning ? 0 : from + place };
}

/** Returns every offset at which the words may begin: where the count says, and where one of their snippets stands. */
function findStarts(text: string, words: string, expected: number): readonly number[] {
  const starts = [expected];
  for (let from = 0; from + SNIPPET <= words.length; from += SNIPPET) {
    const index = nearestIndexOf(text, words.slice(from, from + SNIPPET), expected + from);
    if (index !== undefined) starts.push(index - from);
  }
  return [...new Set(starts)];
}

/**
 * Returns the place in the part of a text that is most like the words around it, or `undefined` when nothing is like them.
 *
 * @remarks
 * Comparing them with a whole chapter would take seconds. So each snippet of the words leads to one spot, and only there all
 * of them are compared. One snippet that is still whole is enough to find them, however far they have moved, unless the same
 * snippet also stands nearer to the count.
 */
export function findChangedWords(
  text: string,
  { around, charactersBefore }: Locator,
): number | undefined {
  const words = around.before + around.after;
  const distance = ({ place }: Fit): number => Math.abs(place - charactersBefore);
  const [best] = findStarts(text, words, charactersBefore - around.before.length)
    .flatMap((start) => fitAt(text, around, start) ?? [])
    // of two that are equally like the words, the one nearer to the count
    .toSorted((a, b) => a.differences - b.differences || distance(a) - distance(b));
  return best?.place;
}
