// One book on a shelf: its cover, the signs on it, and what a finger finds in its corners.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { memo, type ReactNode } from "react";
import type { ShelfBook } from "../arrange-shelf.ts";
import { useCoverPicture } from "../use-cover-picture.ts";
import type { BookGridProps } from "./book-grid.tsx";
import { BookCover } from "./book-cover.tsx";
import { CoverButton } from "./cover-button.tsx";
import { CoverMarks, marksId } from "./cover-marks.tsx";
import { MoreButton } from "./more-button.tsx";
import { WishButton } from "./wish-button.tsx";
import "./caption.css";
import "./shelf-place.css";

interface ShelfPlaceProps {
  readonly book: ShelfBook;
  readonly context: ModuleContext;
  /** It has just come: a light goes around it once. */
  readonly isNew: boolean;
  readonly canOpen: boolean;
  /** Whether the title stands below the cover. On a plank the cover stands on the wood. */
  readonly hasCaption?: boolean;
  /** The shelf of the reader on which this one is. The same book stands at its usual place too, so nothing here may have its `id`. */
  readonly shelfId?: string | undefined;
  readonly onFailure: (failure: Failure | undefined) => void;
}

/**
 * Draws it as a part of a list.
 *
 * `memo`, because the shelf changes with every page that is turned: a book of which nothing has changed is still the same object
 * (`keepUnchanged`) and is not drawn again.
 */
export const ShelfPlace = memo(function ShelfPlace({
  book,
  context,
  isNew,
  canOpen,
  hasCaption = false,
  shelfId,
  onFailure,
}: ShelfPlaceProps): ReactNode {
  const cover = useCoverPicture(book.cover, context);
  const { id, title, authors, language, shelf } = book;
  const canBeWanted = shelfId === undefined && (shelf === "new" || shelf === "wanted");
  return (
    // "Show" finds it by its id (use-show-book.ts).
    <li className={`library-book${isNew ? " library-book--new" : ""}`} data-book={id}>
      <div className="library-book-front">
        <CoverButton {...{ book, canOpen, shelfId }} describedBy={marksId(id, shelfId)}>
          <BookCover book={book} {...cover}>
            <CoverMarks book={book} shelfId={shelfId} />
          </BookCover>
        </CoverButton>
        <MoreButton {...{ book, canOpen, shelfId }} isOnCover />
        {canBeWanted && <WishButton {...{ book, context, onFailure }} />}
      </div>
      {/* Cut where it is too long: the cover has the whole name for a screen reader, and the sheet of the book shows it. */}
      {hasCaption && (
        <span className="library-caption" lang={language} data-shortened="" aria-hidden="true">
          <span className="library-caption-title">{title}</span>
          {authors.length > 0 && (
            <span className="library-caption-authors">{authors.join(", ")}</span>
          )}
        </span>
      )}
    </li>
  );
});

/** The same for all books of a row. */
export const placesOf = (
  books: readonly ShelfBook[],
  { context, newBooks, canOpen, shelfId, onFailure }: Omit<BookGridProps, "first" | "books">,
): ReactNode =>
  books.map((book) => (
    <ShelfPlace
      key={book.id}
      book={book}
      isNew={newBooks.has(book.id)}
      canOpen={canOpen(book)}
      {...{ context, shelfId, onFailure }}
    />
  ));
