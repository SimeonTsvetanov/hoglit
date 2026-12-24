// All books but the one to continue, each with its cover and how far it is read.
import type { ModuleContext } from "@app/core/contracts";
import { memo, type ReactNode } from "react";
import { useWords } from "../../../shell/words/index.ts";
import { fullNameOf, type ShelfBook } from "../arrange-shelf.ts";
import { fitWords } from "../drawn-cover.ts";
import type { CanOpen } from "../open-book.ts";
import { useCoverPicture } from "../use-cover-picture.ts";
import { useGrowingCount } from "../use-growing-count.ts";
import { libraryWords } from "../words.ts";
import { BookCover } from "./book-cover.tsx";
import { CoverButton } from "./cover-button.tsx";
import { MoreButton } from "./more-button.tsx";
import "./book-grid.css";

interface BookGridProps {
  readonly books: readonly ShelfBook[];
  readonly context: ModuleContext;
  /** Whether a tap on a cover opens the book. */
  readonly canOpen: CanOpen;
}

interface GridBookProps extends Pick<BookGridProps, "context"> {
  readonly book: ShelfBook;
  readonly canOpen: boolean;
}

/** Draws the books in their order. The first windowful comes at once, the rest in small steps behind it. */
export function BookGrid({ books, context, canOpen }: BookGridProps): ReactNode {
  const say = useWords(libraryWords);
  const count = useGrowingCount(books.length);
  if (books.length === 0) return null;
  return (
    <ul className="library-books" aria-label={say("shelf.books")}>
      {books.slice(0, count).map((book) => (
        <GridBook key={book.id} book={book} context={context} canOpen={canOpen(book)} />
      ))}
    </ul>
  );
}

// `memo`, because the shelf changes with every page that is turned: a book of which nothing has changed is still the same object
// (`keepUnchanged`) and is not drawn again.
const GridBook = memo(function GridBook({ book, context, canOpen }: GridBookProps): ReactNode {
  const say = useWords(libraryWords);
  const cover = useCoverPicture(book.cover, context);
  const { id, language } = book;
  return (
    // "Show" finds it by its id (use-show-book.ts).
    <li className="library-book" data-book={id}>
      <CoverButton book={book} canOpen={canOpen}>
        <BookCover book={book} {...cover} />
      </CoverButton>
      <p className="library-book-state">
        <MoreButton book={book} canOpen={canOpen} />
      </p>
      {cover.picture === "none" && !fitWords(book).isWhole && (
        <details className="library-whole-title">
          <summary>{say("book.wholeTitle")}</summary>
          <p lang={language}>{fullNameOf(book)}</p>
        </details>
      )}
    </li>
  );
});
