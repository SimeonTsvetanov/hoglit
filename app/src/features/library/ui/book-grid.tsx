// Books in rows below each other, each with its cover and its title: what a search has found, and a shelf that shows all it has.
import type { Failure, ModuleContext } from "@app/core/contracts";
import type { ReactNode } from "react";
import { useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import type { CanOpen } from "../open-book.ts";
import { useGrowingCount } from "../use-growing-count.ts";
import { libraryWords } from "../words.ts";
import { ShelfPlace } from "./shelf-place.tsx";
import "./book-grid.css";

/** What a list of books needs. */
export interface BookGridProps {
  /** What stands before them, such as the cover that adds a book. */
  readonly first?: ReactNode;
  readonly books: readonly ShelfBook[];
  readonly context: ModuleContext;
  /** The books that have just come: they light up once. */
  readonly newBooks: ReadonlySet<string>;
  /** Whether a tap on a cover opens the book. */
  readonly canOpen: CanOpen;
  /** The shelf of the reader on which these are, where a book can stand besides its usual place. */
  readonly shelfId?: string;
  /** Hears why something about a book was not kept. */
  readonly onFailure: (failure: Failure | undefined) => void;
}

/** Draws the books in their order. The first windowful comes at once, the rest in small steps behind it. */
export function BookGrid({ first, books, newBooks, canOpen, ...given }: BookGridProps): ReactNode {
  const say = useWords(libraryWords);
  const count = useGrowingCount(books.length);
  if (books.length === 0) return null;
  return (
    <ul className="library-books" aria-label={say("shelf.books")}>
      {first !== undefined && <li className="library-place">{first}</li>}
      {books.slice(0, count).map((book) => (
        <ShelfPlace
          key={book.id}
          book={book}
          isNew={newBooks.has(book.id)}
          canOpen={canOpen(book)}
          hasCaption
          {...given}
        />
      ))}
    </ul>
  );
}
