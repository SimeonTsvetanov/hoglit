// The cover of a book: the picture from its file, or one that the app draws from the title.
import type { ReactNode } from "react";
import type { ShelfBook } from "../arrange-shelf.ts";
import { chooseField, fitWords } from "../drawn-cover.ts";
import type { useCoverPicture } from "../use-cover-picture.ts";
import "./book-cover.css";

/** The book, and what `useCoverPicture` returned for it. */
interface BookCoverProps extends ReturnType<typeof useCoverPicture> {
  readonly book: ShelfBook;
}

/** Draws the cover, and along its lower edge how far the book is read. It is as wide as the box it stands in. */
export function BookCover({ book, picture, box, giveUp }: BookCoverProps): ReactNode {
  const { title, authors, reading } = book;
  const name = [title, ...authors].join(", ");
  return (
    <div className="library-cover" ref={box}>
      {/* The book has its name before its picture: most covers of a long shelf are never opened. */}
      {picture === "waiting" && (
        <span className="library-cover-waiting" role="img" aria-label={name} />
      )}
      {picture === "none" && <DrawnCover {...book} />}
      {typeof picture === "object" && (
        <div className="library-cover-picture">
          <img
            src={picture.address}
            alt={name}
            decoding="async"
            draggable={false}
            onError={giveUp}
          />
        </div>
      )}
      {reading.state === "started" && reading.percent !== undefined && (
        // Hidden from a screen reader, which finds the same number in words beside the cover.
        <progress
          className="library-cover-read"
          value={reading.percent}
          max={100}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

function DrawnCover({ id, title, authors, language }: ShelfBook): ReactNode {
  const words = fitWords({ title, authors });
  return (
    // The language of the book, which can be another one than that of the app: a long word is divided by its rules.
    <div className={`library-drawn library-drawn--${String(chooseField(id))}`} lang={language}>
      <p className={`library-drawn-title library-drawn-title--${words.size}`}>{words.title}</p>
      {words.authors !== "" && <p className="library-drawn-authors">{words.authors}</p>}
    </div>
  );
}
