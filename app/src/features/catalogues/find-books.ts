// Finds a book in the lists: by what was typed, and by a topic.
import { foldText } from "@app/core/text";
import type { FreeBook, Topic } from "./free-book.ts";

/** What the reader looks for. */
export interface Wish {
  readonly typed: string;
  /** Missing for all of them. */
  readonly topic?: Topic | undefined;
}

/** No title is longer, and what is pasted can be a whole chapter. */
const MOST_CHARACTERS = 200;

/**
 * Prepares a search. A book fits when each word that was typed is a part of its title or of its author, in any order, as on the shelf.
 * Preparing takes nearly all of the time, so keep the search as long as the list.
 */
export function createFinder(books: readonly FreeBook[]): (wish: Wish) => readonly FreeBook[] {
  const prepared = books.map((book) => ({ book, text: foldText(`${book.title} ${book.author}`) }));
  return ({ typed, topic }) => {
    const words = foldText(typed.slice(0, MOST_CHARACTERS)).split(" ");
    return prepared
      .filter(
        ({ book, text }) =>
          (topic === undefined || book.topics.includes(topic)) &&
          words.every((word) => text.includes(word)),
      )
      .map(({ book }) => book);
  };
}
