// The search in the shelf.
import type { Stored } from "../contracts/index.ts";
import { foldText } from "./folded-text.ts";
import type { Book } from "./records.ts";
import { keepOnShelf } from "./shelf.ts";
import { MOST_CHARACTERS } from "./shown-text.ts";

/** Returns the books that fit what the reader has typed so far, in the order in which the search got them. */
export type ShelfSearch = (typed: string) => readonly Stored<Book>[];

/**
 * Prepares a search in the titles, authors and series of the books on the shelf.
 *
 * @remarks
 * A book fits when each word that was typed is a part of one of these texts, in any order: "carr ali" finds "Alice" by
 * Lewis Carroll. What does not count, such as capitals and accents, stands at `foldText`. Without a word every book fits.
 *
 * Preparing takes nearly all of the time. Keep the search until the books change, and do not prepare one for each letter.
 *
 * @param books - In the order in which the results should come, such as that of `shelfByTitle`.
 */
export function createShelfSearch(books: readonly Stored<Book>[]): ShelfSearch {
  const prepared = keepOnShelf(books).map((book) => ({
    book,
    text: foldText([book.title, ...book.authors, book.series?.name ?? ""].join(" ")),
  }));
  return (typed) => {
    // No title is longer, and what a reader pastes can be: a whole chapter would stop the app for a while.
    const words = foldText(typed.slice(0, MOST_CHARACTERS)).split(" ");
    return prepared
      .filter(({ text }) => words.every((word) => text.includes(word)))
      .map(({ book }) => book);
  };
}
