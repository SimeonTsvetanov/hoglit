// The cover as a button that opens the book.
import type { ReactNode } from "react";
import { fullNameOf, type ShelfBook } from "../arrange-shelf.ts";
import { coverId, openBook } from "../open-book.ts";
import "./cover-button.css";

interface CoverButtonProps {
  readonly book: ShelfBook;
  /** `false`: the cover stands there as a picture. */
  readonly canOpen: boolean;
  /** The `id` of what a screen reader says after the name, such as how far the book is read. */
  readonly describedBy?: string;
  /** The cover itself first: that is what grows into the page. Then, perhaps, the words below it. */
  readonly children: ReactNode;
}

/** Makes a cover a button. It is called what the book is called, whole: on a drawn cover a long title is cut. */
export function CoverButton({ book, canOpen, describedBy, children }: CoverButtonProps): ReactNode {
  if (!canOpen) return children;
  const { id } = book;
  return (
    <button
      type="button"
      className="library-cover-button"
      // A book that was read moves to the top of the shelf, and there the focus finds its cover again (use-screen-focus.ts).
      id={coverId(id)}
      aria-label={fullNameOf(book)}
      aria-describedby={describedBy}
      onClick={() => {
        openBook(book);
      }}
    >
      {children}
    </button>
  );
}
