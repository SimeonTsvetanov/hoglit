// Cuts a chapter into what a voice says in one breath: a sentence, or a part of a very long one.
import type { ChapterText } from "@app/core/contracts";
import { countedText, splitSentences } from "@app/core/text";

/** A piece of a chapter that a voice says without a stop. `from` and `to` are offsets in the text of the chapter. */
export interface SpokenSentence {
  readonly chapter: number;
  readonly from: number;
  readonly to: number;
  /** What the voice gets: without soft hyphens, and with one space where the book has several. */
  readonly words: string;
}

/**
 * The longest piece, in characters: about half a minute. Whoever pauses hears the piece again from its beginning, and the voices
 * of Android refuse texts of more than 4,000.
 */
const LONGEST = 400;

/** Behind these signs a voice takes a breath anyway. */
const BREATH = /[;:,–—][\p{Pf}\p{Pe}"']*\p{White_Space}|\p{White_Space}[–—]/gu;
const CAN_BE_SAID = /[\p{L}\p{N}]/u;

/** Returns where a text that is too long is cut: behind the last breath of its first part, or else behind a word. */
function findCut(text: string): number {
  const start = text.slice(0, LONGEST);
  const breath = [...start.matchAll(BREATH)].at(-1);
  if (breath !== undefined) return breath.index + breath[0].length;
  const gap = start.lastIndexOf(" ");
  return gap > 0 ? gap + 1 : LONGEST;
}

/** Cuts a sentence until no part is too long. The parts, joined, are the sentence again. */
function cutLong(sentence: string): readonly string[] {
  const parts: string[] = [];
  let rest = sentence;
  while (rest.length > LONGEST) {
    const cut = findCut(rest);
    parts.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  return [...parts, rest];
}

/**
 * Returns everything in a chapter that can be said, in its order. What has no letter and no digit, such as three stars between
 * two scenes, is left out.
 */
export function cutChapter(
  chapter: number,
  { text, lines, language }: ChapterText,
): readonly SpokenSentence[] {
  const starts = [...new Set([0, ...lines])];
  return starts.flatMap((start, index) => {
    let from = start;
    const line = text.slice(start, starts[index + 1] ?? text.length);
    return splitSentences(line, language)
      .flatMap(cutLong)
      .flatMap((part) => {
        const begins = from + (part.length - part.trimStart().length);
        const ends = from + part.trimEnd().length;
        from += part.length;
        const words = countedText(part)
          .replace(/\p{White_Space}+/gu, " ")
          .trim();
        return CAN_BE_SAID.test(words) ? [{ chapter, from: begins, to: ends, words }] : [];
      });
  });
}
