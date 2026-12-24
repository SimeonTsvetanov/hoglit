// The line below a cover: how far the book is read, and the way to what else can be done with it.
import type { ReactNode } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import { libraryWords } from "../words.ts";
import { BookState } from "./book-state.tsx";
import "./more-button.css";

interface MoreButtonProps {
  readonly book: ShelfBook;
  /** Whether the cover is a button. Its name then says to a screen reader whose "More" this is. */
  readonly canOpen: boolean;
}

/** The whole line is the button, because beside the word there is no room for a target of its own. */
export function MoreButton({ book: { id, reading, medium }, canOpen }: MoreButtonProps): ReactNode {
  const say = useWords(libraryWords);
  return (
    <button
      type="button"
      className="library-more"
      // The book can move while the alert is open, and there the focus finds its button again (use-screen-focus.ts).
      id={`more-${id}`}
      aria-haspopup="dialog"
      aria-describedby={canOpen ? `cover-${id}` : undefined}
      onClick={() => {
        openScreen("alert.book", { bookId: id });
      }}
    >
      <span>
        <BookState reading={reading} medium={medium} />
      </span>
      <svg
        className="library-more-dots"
        viewBox="0 0 4 16"
        role="img"
        aria-label={say("book.more")}
      >
        <circle cx="2" cy="2" r="1.75" />
        <circle cx="2" cy="8" r="1.75" />
        <circle cx="2" cy="14" r="1.75" />
      </svg>
    </button>
  );
}
