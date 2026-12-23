// Stored books for the tests of the shelf.
import type { Stored } from "@app/core/contracts";
import type { Book } from "@app/core/library";

/** Makes a book on the shelf. Its id is its title when none is given. */
export function madeUpBook(book: Partial<Stored<Book>> & Pick<Book, "title">): Stored<Book> {
  return {
    id: book.title,
    version: 4,
    authors: [],
    addedAt: 0,
    isOnShelf: true,
    isFinished: false,
    ...book,
  };
}

/** Returns the titles of books in their order. */
export function titlesOf(books: readonly Book[]): readonly string[] {
  return books.map(({ title }) => title);
}
