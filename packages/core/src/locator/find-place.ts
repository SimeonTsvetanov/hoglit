// Finds a stored place again, in the same chapter or in one whose text has changed.
import type { Locator } from "../contracts/index.ts";
import { countedText, offsetAfter } from "../text/index.ts";
import { findChangedWords } from "./find-changed-words.ts";
import { nearestIndexOf } from "./nearest-index-of.ts";
import { startOfPair } from "./start-of-pair.ts";

/**
 * What became of the words around a place, and with it how exact the answer is. The surest comes first:
 *
 * - `"same"`: they stand where the count says. This is the letter.
 * - `"moved"`: they stand somewhere else, unchanged. This is the letter. Only when a chapter says the same words more than
 *   once, as a refrain does, can it be another copy of them: the nearest to the count that has not changed, however far.
 * - `"changed"`: some of them are different now. As a rule this is the letter. It can be some letters off when the word at
 *   the place itself has changed, and at either end of a chapter, where words stand on one side only. The beginning of a
 *   chapter stays its beginning, also when up to 40 new letters stand in front of it. When the words are gone, a sentence
 *   much like them can be taken for them.
 * - `"gone"`: nothing is like them. This is only as far into the chapter as the place was, by its share.
 */
export type WordsFound = "same" | "moved" | "changed" | "gone";

/** Where a stored place is now. */
export interface FoundPlace {
  /** The offset of the letter in the text that was searched, from 0 to its length. */
  readonly offset: number;
  /** How exact the offset is. */
  readonly words: WordsFound;
}

/** Finds a place in a text without soft hyphens, where an offset is a number of counted characters. */
function findInCounted(text: string, locator: Locator): FoundPlace {
  const { around, charactersBefore, progress } = locator;
  const words = around.before + around.after;
  const byShare = Math.round(progress * text.length);
  // Without words nothing can say whether the count is right, unless there is still nothing to read.
  if (words === "") return { offset: byShare, words: text === "" ? "same" : "gone" };

  // Whole words anywhere are believed before changed ones at the count: verses are much alike, and a wrong count then points
  // into another one.
  const start = nearestIndexOf(text, words, charactersBefore - around.before.length);
  if (start !== undefined) {
    const offset = start + around.before.length;
    return { offset, words: offset === charactersBefore ? "same" : "moved" };
  }
  const changed = findChangedWords(text, locator);
  if (changed !== undefined) return { offset: changed, words: "changed" };
  return { offset: byShare, words: "gone" };
}

/**
 * Finds a place in the text of its chapter, and says how exact the answer is.
 *
 * @remarks
 * The count only says where to look first; the words around the place decide. It always answers, because a reader who opens a
 * book has to land somewhere.
 *
 * @param text - The whole text of the chapter `locator.chapter`, from any engine. It may hold soft hyphens, also where the
 * text that the place was written in had none.
 * @param locator - A place from `writeLocator` of this version or of another one.
 */
export function findPlace(text: string, locator: Locator): FoundPlace {
  const counted = countedText(text);
  const { offset, words } = findInCounted(counted, locator);
  return { offset: offsetAfter(text, { count: startOfPair(counted, offset) }), words };
}
