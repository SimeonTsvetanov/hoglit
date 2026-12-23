// Writes a place down so that it can be found again.
import type { Locator } from "../contracts/index.ts";
import { COUNTING_RULE, countCharacters, countedText } from "../text/index.ts";
import { startOfPair } from "./start-of-pair.ts";

/**
 * How many characters are kept on each side of a place: enough for a dozen and a half words, which hardly ever stand twice
 * in a chapter. Both numbers may change without a storage step, because a stored place may hold up to 200.
 */
const KEPT_BEFORE = 40;
const KEPT_AFTER = 60;

/**
 * Writes down the place of a letter.
 *
 * @remarks
 * Any letter can be a place. Which one is worth keeping, usually the beginning of a sentence, is decided by the engine that
 * knows the page. Inside an emoji the place is its beginning.
 *
 * @param text - The whole text of the chapter of the file, also when an engine shows only a piece of it. It may hold soft
 * hyphens or not: the same letter gives the same `Locator`.
 * @param place - `chapter`: the number of the chapter, from 0. `offset`: where the letter stands in `text`; the length of
 * the text is the place behind its last letter.
 * @throws {@link RangeError} when `offset` lies outside of `text`: it was measured in another text.
 */
export function writeLocator(
  text: string,
  { chapter, offset }: { readonly chapter: number; readonly offset: number },
): Locator {
  if (!Number.isInteger(offset) || offset < 0 || offset > text.length) {
    throw new RangeError(
      `The offset ${String(offset)} is not in the text of chapter ${String(chapter)}, which has ` +
        `${String(text.length)} characters. Measure it in the same text that you give to writeLocator.`,
    );
  }
  const counted = countedText(text);
  const place = startOfPair(counted, countCharacters(text.slice(0, offset)));
  const from = startOfPair(counted, Math.max(0, place - KEPT_BEFORE));
  const to = startOfPair(counted, Math.min(counted.length, place + KEPT_AFTER));
  return {
    chapter,
    charactersBefore: place,
    countingRule: COUNTING_RULE,
    around: { before: counted.slice(from, place), after: counted.slice(place, to) },
    progress: counted === "" ? 0 : place / counted.length,
  };
}
