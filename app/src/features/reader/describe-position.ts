// Where a reader is, in the numbers of the quiet line: the time to the end of the chapter and the share that is read.
import type { Outline, PagesShown } from "@app/core/contracts";
import {
  findEntryAt,
  hasChapters,
  measureBook,
  measureLeft,
  secondsToRead,
} from "@app/core/sessions";

/** What the quiet line and the bars say of an open page. Whatever nobody can know is `undefined`, never a guess. */
export interface Position {
  readonly minutesLeft: number | undefined;
  /** What ends after these minutes. A book without chapters is one piece (docs/SPEC.md E-16), and a cover is no chapter. */
  readonly nextEnd: "chapter" | "book";
  /** The pages that are seen and how many there are, in a book whose pages are the same on every screen. */
  readonly page: PagesShown["page"];
  /** From 0 to 100, as a whole number. */
  readonly percent: number | undefined;
  /** The title of the entry in the contents. Missing before the first one; empty when the book gives it none. */
  readonly chapterTitle: string | undefined;
}

/**
 * Describes the page that is open.
 *
 * @param outline - That of the edition. Missing until its text has been counted.
 * @param wordsPerMinute - The speed of this reader.
 */
export function describePosition(
  outline: Outline | undefined,
  { place, isEnd, page }: PagesShown,
  wordsPerMinute: number,
): Position {
  const left = measureLeft(outline, place);
  if (outline === undefined || left === undefined) {
    return {
      minutesLeft: undefined,
      nextEnd: "book",
      page,
      percent: isEnd ? 100 : undefined,
      chapterTitle: undefined,
    };
  }
  const isDivided = hasChapters(outline);
  const entry = isDivided ? findEntryAt(outline, place) : undefined;
  const { characters } = measureBook(outline);
  // What stands before the first entry, such as the cover, is no chapter that could end.
  const nextEnd = entry === undefined ? "book" : "chapter";
  const minutes = toMinutes(left[nextEnd].words, wordsPerMinute);
  return {
    // Behind the last word there can be a picture, and that takes nobody a minute.
    minutesLeft: minutes === 0 ? undefined : minutes,
    nextEnd,
    page,
    // Rounded down, as on the shelf: only the last page says 100.
    percent: isEnd ? 100 : sharePercent(characters - left.book.characters, characters),
    chapterTitle: entry === undefined ? undefined : outline.contents[entry]?.title,
  };
}

/** Returns the whole minutes that so many words take. A begun minute counts: the last line of a chapter is not "0 minutes". */
export function toMinutes(words: number, wordsPerMinute: number): number {
  return Math.ceil(secondsToRead(words, wordsPerMinute) / 60);
}

function sharePercent(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.min(99, Math.floor((part * 100) / whole));
}
