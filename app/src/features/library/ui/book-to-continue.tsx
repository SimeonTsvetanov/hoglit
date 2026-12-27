// The book that was read last, large and on top.
import type { ModuleContext } from "@app/core/contracts";
import { type ReactNode, useId } from "react";
import { Button, Icon } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import { openBook } from "../open-book.ts";
import { useCoverPicture } from "../use-cover-picture.ts";
import { libraryWords } from "../words.ts";
import { BookCover } from "./book-cover.tsx";
import { BookState } from "./book-state.tsx";
import { CoverButton } from "./cover-button.tsx";
import { MoreButton } from "./more-button.tsx";
import "./book-to-continue.css";

/** From so many letters on a title gets smaller ones, or beside the cover it would fill the whole window of a phone. */
const LONG_TITLE = 32;

/** A longer one has no room in two lines of large letters, not even in the window of a computer. */
const LONGEST_TITLE = 48;

/** Returns the classes of a title with so many letters. */
function titleClass(letters: number): string {
  const name = "library-continue-title";
  if (letters <= LONG_TITLE) return name;
  return letters <= LONGEST_TITLE
    ? `${name} ${name}--long`
    : `${name} ${name}--long ${name}--longest`;
}

interface BookToContinueProps {
  readonly book: ShelfBook;
  readonly context: ModuleContext;
  /** Whether the book can be opened at the kept place. */
  readonly canOpen: boolean;
}

/** Draws the book with its title and how far it is read, and the button that opens it at the kept place. */
export function BookToContinue({ book, context, canOpen }: BookToContinueProps): ReactNode {
  const say = useWords(libraryWords);
  const titleId = useId();
  const cover = useCoverPicture(book.cover, context);
  const { id, medium, title, authors, language } = book;
  const isHeard = medium === "audio";
  return (
    <section className="library-continue" data-book={id} aria-labelledby={titleId}>
      {/* While it is no button, it is hidden from a screen reader: the words beside it say all that stands on it. */}
      <div className="library-continue-cover" aria-hidden={!canOpen}>
        <CoverButton book={book} canOpen={canOpen}>
          <BookCover book={book} {...cover} />
        </CoverButton>
      </div>
      <div className="library-continue-words">
        <p className="library-continue-kind">
          {say(isHeard ? "book.toListen" : "book.toContinue")}
        </p>
        <h2
          id={titleId}
          className={titleClass(title.length)}
          lang={language}
          data-shortened="" // a file without a proper title can have a very long one; the sheet of the book shows all of it
        >
          {title}
        </h2>
        {authors.length > 0 && <p className="library-continue-authors">{authors.join(", ")}</p>}
      </div>
      <MoreButton book={book} canOpen={canOpen} />
      <div className="library-continue-way">
        <BookState {...book} />
        {canOpen && (
          <Button
            kind="main"
            onClick={() => {
              openBook(book);
            }}
          >
            <Icon name={isHeard ? "play" : "book"} />
            {say("book.continue")}
          </Button>
        )}
      </div>
    </section>
  );
}
