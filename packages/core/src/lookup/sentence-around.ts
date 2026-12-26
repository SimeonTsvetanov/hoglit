// The sentence in which a word stands, so that the list My words shows how it was used.
import type { ChapterText } from "../contracts/index.ts";
import { countedText, offsetAfter, splitSentences } from "../text/index.ts";

/** A list with longer ones cannot be read. */
const LONGEST = 300;

/**
 * Finds the sentence around a place of a chapter.
 *
 * @param charactersBefore - That of the `Locator` of the word.
 * @returns It as one reads it, without soft hyphens. Of a very long one the part around the word, with "…" where it is cut.
 */
export function sentenceAround(
  { text, lines, language }: ChapterText,
  charactersBefore: number,
): string {
  const at = offsetAfter(text, { count: charactersBefore });
  const lineStart = lines.findLast((line) => line <= at) ?? 0;
  const lineEnd = lines.find((line) => line > at) ?? text.length;
  let from = lineStart;
  for (const sentence of splitSentences(text.slice(lineStart, lineEnd), language)) {
    if (at < from + sentence.length) return cut(sentence, at - from);
    from += sentence.length;
  }
  return "";
}

function cut(sentence: string, at: number): string {
  if (sentence.length <= LONGEST) return tidy(sentence);
  const from = Math.max(0, Math.min(at - LONGEST / 2, sentence.length - LONGEST));
  const to = from + LONGEST;
  // Whole words only: the ones at both edges are cut.
  const part = sentence.slice(from, to);
  const begins = from === 0 ? 0 : part.indexOf(" ") + 1;
  const ends = to >= sentence.length ? part.length : part.lastIndexOf(" ");
  const middle = tidy(part.slice(begins, ends));
  return `${from === 0 ? "" : "…"}${middle}${to >= sentence.length ? "" : "…"}`;
}

const tidy = (text: string): string =>
  countedText(text)
    .replace(/\p{White_Space}+/gu, " ")
    .trim();
