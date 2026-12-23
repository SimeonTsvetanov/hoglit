// The orders in which the books stand on the shelf.
import type { Stored } from "../contracts/index.ts";
import { foldText } from "./folded-text.ts";
import type { Book } from "./records.ts";

/** What a book is sorted by, the most important first. */
interface SortKey {
  readonly book: Stored<Book>;
  /** The series, or the title of a book without one. */
  readonly name: string;
  readonly numberInSeries: number;
  readonly title: string;
}

/** Longer than any number in a title. A longer one is still sorted, but as a text. */
const DIGITS = 20;

/**
 * An English article in front of another word, also behind a quotation mark. No language is asked: too many files name a
 * wrong one, or none.
 */
const ARTICLE = /^[^\p{L}\p{N}]*(?:the|an?)\p{Z}+(?=\P{Z}*[\p{L}\p{N}])/iu;

/** Returns the form of a title or a series whose order as plain text is the order on the shelf. */
function toSortedForm(text: string): string {
  // The article goes first: once folded, the "À" of "À rebours" and the "A." of "A.I." look like one.
  const folded = foldText(text.replace(ARTICLE, ""));
  // With as many digits each, "book 2" comes before "book 10" as a text too.
  return folded.replace(/\d+/g, (digits) => digits.padStart(DIGITS, "0"));
}

function makeSortKey(book: Stored<Book>): SortKey {
  const title = toSortedForm(book.title);
  return {
    book,
    title,
    name: book.series === undefined ? title : toSortedForm(book.series.name),
    numberInSeries: book.series?.number ?? Number.POSITIVE_INFINITY,
  };
}

function compare<Value extends string | number>(a: Value, b: Value): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function compareSortKeys(a: SortKey, b: SortKey): number {
  return (
    compare(a.name, b.name) ||
    compare(a.numberInSeries, b.numberInSeries) ||
    compare(a.title, b.title) ||
    // so that two books with one title always stand in the same order
    compare(a.book.id, b.book.id)
  );
}

/** Leaves out the books that were taken off the shelf: their records stay, and a list from the storage holds them. */
export function keepOnShelf(books: readonly Stored<Book>[]): readonly Stored<Book>[] {
  return books.filter(({ isOnShelf }) => isOnShelf);
}

/**
 * Returns the books on the shelf in the order of their titles.
 *
 * @remarks
 * - Numbers come before Latin letters, and those before Cyrillic ones. Capitals, accents and punctuation do not count, nor
 *   does "The", "A" or "An" in front: "The Hobbit" stands under H.
 * - The books of a series stand together, where the name of the series belongs, by their number. One without a number
 *   comes after the others.
 * - "Book 2" comes before "Book 10".
 *
 * The order is that of the letters in Unicode, which is the Bulgarian and the English alphabet. `Intl.Collator` is not
 * asked: its order differs between browsers, their versions and the language, and the shelf would change with an update.
 */
export function shelfByTitle(books: readonly Stored<Book>[]): readonly Stored<Book>[] {
  return keepOnShelf(books)
    .map(makeSortKey)
    .sort(compareSortKeys)
    .map(({ book }) => book);
}

/**
 * Returns the books on the shelf, the one used last first. To add a book is to use it, so a new one stands on top.
 *
 * @param lastReadAt - Returns the moment at which a book was last read, in milliseconds, or `undefined` when it was not
 * opened yet. It comes from the places of its editions, which this module does not know.
 */
export function shelfByLastUse(
  books: readonly Stored<Book>[],
  lastReadAt: (book: Stored<Book>) => number | undefined,
): readonly Stored<Book>[] {
  return keepOnShelf(books)
    .map((book) => ({ book, usedAt: Math.max(book.addedAt, lastReadAt(book) ?? 0) }))
    .sort((a, b) => compare(b.usedAt, a.usedAt) || compare(a.book.id, b.book.id))
    .map(({ book }) => book);
}
