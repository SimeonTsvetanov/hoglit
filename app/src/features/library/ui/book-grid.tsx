// All books but the one to continue, each with its cover, its title and how far it is read.
import type { ModuleContext } from "@app/core/contracts";
import { memo, type ReactNode } from "react";
import { useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import type { CanOpen } from "../open-book.ts";
import { useCoverPicture } from "../use-cover-picture.ts";
import { useGrowingCount } from "../use-growing-count.ts";
import { libraryWords } from "../words.ts";
import { BookCover } from "./book-cover.tsx";
import { CoverButton } from "./cover-button.tsx";
import { CoverMarks, marksId } from "./cover-marks.tsx";
import { MoreButton } from "./more-button.tsx";
import "./book-grid.css";

interface BookGridProps {
  readonly books: readonly ShelfBook[];
  readonly context: ModuleContext;
  /** The books that have just come: they light up once. */
  readonly newBooks: ReadonlySet<string>;
  /** Whether a tap on a cover opens the book. */
  readonly canOpen: CanOpen;
  /** What stands before the first book: the empty one with the plus. */
  readonly first?: ReactNode;
}

interface GridBookProps extends Pick<BookGridProps, "context"> {
  readonly book: ShelfBook;
  readonly isNew: boolean;
  readonly canOpen: boolean;
}

/** Draws the books in their order. The first windowful comes at once, the rest in small steps behind it. */
export function BookGrid({ books, context, newBooks, canOpen, first }: BookGridProps): ReactNode {
  const say = useWords(libraryWords);
  const count = useGrowingCount(books.length);
  if (books.length === 0 && first === undefined) return null;
  return (
    <ul className="library-books" aria-label={say("shelf.books")}>
      {first !== undefined && <li className="library-place">{first}</li>}
      {books.slice(0, count).map((book) => (
        <GridBook
          key={book.id}
          book={book}
          context={context}
          isNew={newBooks.has(book.id)}
          canOpen={canOpen(book)}
        />
      ))}
    </ul>
  );
}

// `memo`, because the shelf changes with every page that is turned: a book of which nothing has changed is still the same object
// (`keepUnchanged`) and is not drawn again.
const GridBook = memo(function GridBook({
  book,
  context,
  isNew,
  canOpen,
}: GridBookProps): ReactNode {
  const cover = useCoverPicture(book.cover, context);
  const { id, title, authors, language } = book;
  return (
    // "Show" finds it by its id (use-show-book.ts).
    <li className={`library-book${isNew ? " library-book--new" : ""}`} data-book={id}>
      <CoverButton book={book} canOpen={canOpen} describedBy={marksId(id)}>
        <BookCover book={book} {...cover}>
          <CoverMarks book={book} />
        </BookCover>
        {/* Cut where it is too long: the cover has the whole name for a screen reader, and the sheet of the book shows it. */}
        <span className="library-caption" lang={language} data-shortened="" aria-hidden="true">
          <span className="library-caption-title">{title}</span>
          {authors.length > 0 && (
            <span className="library-caption-authors">{authors.join(", ")}</span>
          )}
        </span>
      </CoverButton>
      <MoreButton book={book} canOpen={canOpen} isOnCover />
    </li>
  );
});
