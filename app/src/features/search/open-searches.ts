// The search of the open book. It outlives its sheet: whoever has gone to a place and comes back finds the list as it was.
import { createSubscribers } from "@app/core/contracts";
import type { FollowBook } from "../../shell/layers/index.ts";
import { currentBook } from "../../shell/reading/index.ts";
import { type BookSearch, createBookSearch } from "./book-search.ts";

const searches = new Map<string, BookSearch>();

/** Returns the search of the open book. Nothing while the book is not open, or its text has not been counted yet. */
export function searchOf(bookId: string | undefined): BookSearch | undefined {
  if (bookId === undefined) return undefined;
  const known = searches.get(bookId);
  if (known !== undefined) return known;
  const book = currentBook(bookId);
  if (book?.outline === undefined) return undefined;
  const subscribers = createSubscribers((cause) => {
    console.error("A list of found places was not drawn. The cause follows.", cause);
  });
  const search: BookSearch = {
    ...createBookSearch(
      { chapterCount: book.outline.chapters.length, readText: book.readText },
      subscribers.callAll,
    ),
    subscribe: subscribers.add,
  };
  searches.set(bookId, search);
  return search;
}

/** The part for the slot `reader.opened`: lets the search go with its book. */
export const followBook: FollowBook = (bookId) => () => {
  searches.get(bookId)?.end();
  searches.delete(bookId);
};
