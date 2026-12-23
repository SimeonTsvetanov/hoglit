// How much is left to read, and how long that takes.
import type { Locator, Outline } from "../contracts/index.ts";
import {
  lengthBetween,
  measureBefore,
  measureBook,
  pointOf,
  type TextLength,
  type TextPoint,
} from "./text-length.ts";

/** How much text comes after a place. The words give the time, with `secondsToRead`; the characters give the share. */
export interface TextLeft {
  /** To the end of the chapter, as the contents of the book name its chapters. */
  readonly chapter: TextLength;
  readonly book: TextLength;
}

/** Orders two points as the text runs: negative when `a` stands before `b`. */
function comparePoints(a: TextPoint, b: TextPoint): number {
  return a.chapter - b.chapter || a.charactersBefore - b.charactersBefore;
}

/**
 * Finds where the next entry of the contents begins; `undefined` when none follows.
 *
 * The contents and not the files of the book decide, because one file often holds several chapters, and one chapter several
 * files. They are searched whole: nothing makes a book list its entries in the order of its text.
 */
function findNextEntry({ contents }: Outline, point: TextPoint): TextPoint | undefined {
  return contents.filter((entry) => comparePoints(entry, point) > 0).toSorted(comparePoints)[0];
}

/**
 * Measures the text after a place: to the end of the chapter, and to the end of the book.
 *
 * @remarks
 * A chapter ends where the next entry of the contents begins, whatever its depth. In the last one, and in a book without
 * contents, both lengths are the same (`docs/SPEC.md` E-16).
 *
 * @param outline - The outline of the edition, as its record holds it: missing until the text has been counted.
 * @returns `undefined` when nobody can know: without an outline, or when the place is in a chapter that the outline does not
 * have. A screen then shows no time, never a guess.
 */
export function measureLeft(outline: Outline | undefined, place: Locator): TextLeft | undefined {
  if (outline === undefined) return undefined;
  const point = pointOf(outline, place);
  if (point === undefined) return undefined;
  const before = measureBefore(outline, point);
  const book = lengthBetween(before, measureBook(outline));
  const next = findNextEntry(outline, point);
  if (next === undefined) return { chapter: book, book };
  return { chapter: lengthBetween(before, measureBefore(outline, next)), book };
}

/**
 * Returns how many seconds it takes to read so many words, as a whole number.
 *
 * @param wordsPerMinute - The speed of this reader, from `learnSpeed`.
 */
export function secondsToRead(words: number, wordsPerMinute: number): number {
  return Math.round((words / wordsPerMinute) * 60);
}
