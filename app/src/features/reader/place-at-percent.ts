// Where a share of the book begins: the way back from the number of the place line to the text.
import type { Outline, TextPoint } from "@app/core/contracts";
import { lengthsOf, measureBook } from "@app/core/sessions";

/** Finds the letter with which so many per cent of the book are behind the reader. 100 is the last letter of the last chapter. */
export function placeAtPercent(outline: Outline, percent: number): TextPoint {
  const chapters = lengthsOf(outline);
  // Rounded up, or the page that opens would say one per cent less than the line did.
  let left = Math.ceil((measureBook(outline).characters * percent) / 100);
  for (const [chapter, { characters }] of chapters.entries()) {
    if (left < characters) return { chapter, charactersBefore: left };
    left -= characters;
  }
  const last = Math.max(0, chapters.length - 1);
  return { chapter: last, charactersBefore: Math.max(0, (chapters[last]?.characters ?? 0) - 1) };
}
