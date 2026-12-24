// The book that was read last, large and on top.
import type { ModuleContext } from "@app/core/contracts";
import { type ReactNode, useId } from "react";
import { useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import { useCoverPicture } from "../use-cover-picture.ts";
import { libraryWords } from "../words.ts";
import { BookCover } from "./book-cover.tsx";
import { BookState } from "./book-state.tsx";
import "./book-to-continue.css";

/** From so many letters on a title gets smaller ones, or beside the cover it would fill the whole window of a phone. */
const LONG_TITLE = 40;

interface BookToContinueProps {
  readonly book: ShelfBook;
  readonly context: ModuleContext;
}

/** Draws the book with its whole title. TODO(W1-28): with the button that opens it at the kept place. */
export function BookToContinue({ book, context }: BookToContinueProps): ReactNode {
  const say = useWords(libraryWords);
  const titleId = useId();
  const cover = useCoverPicture(book.cover, context);
  const { id, title, authors, language, reading } = book;
  return (
    <section className="library-continue" data-book={id} aria-labelledby={titleId}>
      {/* Hidden from a screen reader: the words beside it say all that stands on it. */}
      <div className="library-continue-cover" aria-hidden="true">
        <BookCover book={book} {...cover} />
      </div>
      <div className="library-continue-words">
        <p className="library-continue-kind">{say("book.toContinue")}</p>
        <h2
          id={titleId}
          className={`library-continue-title${title.length > LONG_TITLE ? " library-continue-title--long" : ""}`}
          lang={language}
        >
          {title}
        </h2>
        {authors.length > 0 && <p className="library-continue-authors">{authors.join(", ")}</p>}
        <p className="library-continue-state">
          <BookState reading={reading} />
        </p>
      </div>
    </section>
  );
}
