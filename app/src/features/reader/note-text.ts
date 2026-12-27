// The words of a note of the book, as the sheet shows them: what stands at the place to which its mark leads.
import type { ChapterText } from "@app/core/contracts";
import { offsetAfter } from "@app/core/text";

/** A sheet with more letters is a page. The rest stands where the note stands, one press away. */
const MOST_LETTERS = 600;

/** Up to here from the beginning of its paragraph, the paragraph is shown from its beginning: the note begins there. */
const NEAR_BEGINNING = 200;

/** A paragraph that is only this is the number of the note, and its words stand in the next one. */
const ONLY_A_MARK = /^[[(]?\s*(?:\d{1,4}|[*†‡§¶#]{1,4}|\p{L})?\s*[\])]?\.?$/u;

/** After so many paragraphs with nothing but a mark, there is no note to show. */
const MOST_PARAGRAPHS = 3;

/**
 * Reads the note at a place of a chapter: its paragraph, and the next one when the first holds only its number.
 *
 * @param charactersBefore - That of the `TextPoint` to which the link leads.
 * @returns The words as one reads them, without soft hyphens, cut with "…" when they are many. Empty when nothing stands there.
 */
export function noteTextAt({ text, lines }: ChapterText, charactersBefore: number): string {
  const goal = offsetAfter(text, { count: charactersBefore });
  const first = Math.max(
    0,
    lines.findLastIndex((line) => line <= goal),
  );
  const begin = lines[first] ?? 0;
  // A goal deep in a long paragraph is a place in the running text, and what stands before it is not about it.
  let from = begin > goal || goal - begin > NEAR_BEGINNING ? goal : begin;
  let words = "";
  for (let paragraph = first; paragraph < first + MOST_PARAGRAPHS; paragraph += 1) {
    const end = lines[paragraph + 1] ?? text.length;
    words = tidy(`${words} ${text.slice(from, end)}`);
    if (!ONLY_A_MARK.test(words) || end >= text.length) break;
    from = end;
  }
  return ONLY_A_MARK.test(words) ? "" : cut(words);
}

/** Takes out the soft hyphens, and makes one space of every run of them. */
function tidy(words: string): string {
  return words.replaceAll("\u00AD", "").replace(/\s+/gu, " ").trim();
}

/** Cuts at the end of a word. */
function cut(words: string): string {
  if (words.length <= MOST_LETTERS) return words;
  const part = words.slice(0, MOST_LETTERS);
  const end = part.lastIndexOf(" ");
  return `${part.slice(0, end > MOST_LETTERS / 2 ? end : MOST_LETTERS).trimEnd()}…`;
}
