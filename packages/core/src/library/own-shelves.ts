// The shelves that a reader makes and names. A book can stand on several of them, and keeps its place among the shelves of
// `shelfOf` as well: those say what was read of it, and these say nothing but what the reader means by them.
import type { Stored } from "../contracts/index.ts";
import { foldText } from "../text/index.ts";
import type { OwnShelf } from "./records.ts";

/** Puts the shelf made last in front, where whoever has just made it looks for it. */
export const newestShelfFirst = (
  shelves: readonly Stored<OwnShelf>[],
): readonly Stored<OwnShelf>[] =>
  shelves.toSorted((a, b) => b.madeAt - a.madeAt || a.id.localeCompare(b.id));

/**
 * Returns the books of a shelf with one more among them.
 *
 * @param at - How many books come before it. Without it the book stands in front, where the reader sees it.
 */
export const withBook = (books: readonly string[], bookId: string, at = 0): readonly string[] =>
  withoutBook(books, bookId).toSpliced(at, 0, bookId);

/** Returns the books of a shelf without one. */
export const withoutBook = (books: readonly string[], bookId: string): readonly string[] =>
  books.filter((id) => id !== bookId);

/** Finds the shelf that has a name already, whatever the capitals and accents: two alike could not be told apart. */
export function findShelfNamed(
  shelves: readonly Stored<OwnShelf>[],
  name: string,
): Stored<OwnShelf> | undefined {
  const asked = nameToCompare(name);
  return shelves.find((shelf) => nameToCompare(shelf.name) === asked);
}

/** A name of signs alone, such as "!!!", is compared as it is written. */
const nameToCompare = (name: string): string => foldText(name) || name.trim();
