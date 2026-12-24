// Where the chapters of a book begin and end, as its contents name them. The contents and not the files of the book decide,
// because one file often holds several chapters, and one chapter several files.
import type { Locator, Outline, TextPoint } from "../contracts/index.ts";
import { pointOf } from "./text-length.ts";

/** Orders two points as the text runs: negative when `a` stands before `b`. */
export function comparePoints(a: TextPoint, b: TextPoint): number {
  return a.chapter - b.chapter || a.charactersBefore - b.charactersBefore;
}

/**
 * Finds where the next entry of the contents begins; `undefined` when none follows.
 *
 * They are searched whole: nothing makes a book list its entries in the order of its text.
 */
export function findNextEntry({ contents }: Outline, point: TextPoint): TextPoint | undefined {
  return contents.filter((entry) => comparePoints(entry, point) > 0).toSorted(comparePoints)[0];
}

/**
 * Tells whether a book has chapters: its contents name at least two places. A book with one entry, or with none, is one
 * piece (`docs/SPEC.md` E-16).
 */
export function hasChapters({ contents }: Outline): boolean {
  const [first] = contents;
  return first !== undefined && contents.some((entry) => comparePoints(entry, first) !== 0);
}

/**
 * Tells whether a chapter ends between two pages that follow each other: its next entry begins before the second one.
 *
 * @remarks
 * - A chapter ends where the next entry begins, whatever its depth, as in `measureLeft`.
 * - What stands before the first entry, such as a cover, is no chapter.
 * - The last chapter ends with the book and has no entry after it. Whoever shows the pages knows when that is.
 *
 * @param from - Where the first page begins.
 * @param to - Where the second page begins.
 */
export function endsChapter(outline: Outline, from: Locator, to: Locator): boolean {
  const start = pointOf(outline, from);
  const end = pointOf(outline, to);
  if (start === undefined || end === undefined) return false;
  const next = findNextEntry(outline, start);
  if (next === undefined || comparePoints(next, end) > 0) return false;
  return outline.contents.some((entry) => comparePoints(entry, start) <= 0);
}
