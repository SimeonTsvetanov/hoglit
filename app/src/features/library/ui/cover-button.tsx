// The cover as a button that opens the book.
import type { ReactNode } from "react";
import { fullNameOf, type ShelfBook } from "../arrange-shelf.ts";
import { coverId, openBook } from "../open-book.ts";
import "./cover-button.css";

interface CoverButtonProps {
  readonly book: ShelfBook;
  /** `false`: the cover stands there as a picture. */
  readonly canOpen: boolean;
  /** The cover itself. */
  readonly children: ReactNode;
}

/** Makes a cover a button. It is called what the book is called, whole: on a drawn cover a long title is cut. */
export function CoverButton({ book, canOpen, children }: CoverButtonProps): ReactNode {
  if (!canOpen) return children;
  const { id } = book;
  return (
    <button
      type="button"
      className="library-cover-button"
      // A book that was read moves to the top of the shelf, and there the focus finds its cover again (use-screen-focus.ts).
      id={coverId(id)}
      aria-label={fullNameOf(book)}
      onClick={() => {
        openBook(book);
      }}
    >
      {children}
    </button>
  );
}
