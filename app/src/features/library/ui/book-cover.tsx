// The cover of a book: the picture from its file, or one that the app draws from the title.
import { type ReactNode, useState } from "react";
import { fullNameOf, type ShelfBook } from "../arrange-shelf.ts";
import { chooseField, fitWords } from "../drawn-cover.ts";
import type { useCoverPicture } from "../use-cover-picture.ts";
import "./book-cover.css";

/** The book, and what `useCoverPicture` returned for it. */
interface BookCoverProps extends ReturnType<typeof useCoverPicture> {
  readonly book: ShelfBook;
}

/**
 * Draws the cover, and along its lower edge how far the book is read. It is as wide as the box it stands in.
 *
 * It is made of spans only, because it can stand in a button (cover-button.tsx), and HTML allows no blocks there.
 */
export function BookCover({ book, picture, box, giveUp }: BookCoverProps): ReactNode {
  const { reading } = book;
  const name = fullNameOf(book);
  return (
    <span className="library-cover" ref={box}>
      {/* The book has its name before its picture: most covers of a long shelf are never opened. */}
      {picture === "waiting" && (
        <span className="library-cover-waiting" role="img" aria-label={name} />
      )}
      {picture === "none" && <DrawnCover {...book} />}
      {typeof picture === "object" && (
        <PictureCover address={picture.address} name={name} giveUp={giveUp} />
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
    </span>
  );
}

/** A picture between these shapes, width by height, fills the cover and loses hardly a finger's breadth at its edges. */
const USUAL_SHAPES = { narrowest: 0.6, widest: 0.76 } as const;

interface PictureCoverProps {
  readonly address: string;
  readonly name: string;
  readonly giveUp: () => void;
}

/**
 * Every cover has the same shape. A picture with quite another one, such as the square of an audiobook, is shown whole, neither
 * stretched nor cut, and what it leaves free is filled with itself, large and blurred.
 */
function PictureCover({ address, name, giveUp }: PictureCoverProps): ReactNode {
  const [isOdd, setIsOdd] = useState(false);
  return (
    <span className={`library-cover-picture${isOdd ? " library-cover-picture--odd" : ""}`}>
      {isOdd && <img className="library-cover-fill" src={address} alt="" draggable={false} />}
      <img
        className="library-cover-whole"
        src={address}
        alt={name}
        decoding="async"
        draggable={false}
        onError={giveUp}
        onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) => {
          const shape = naturalWidth / naturalHeight;
          setIsOdd(shape < USUAL_SHAPES.narrowest || shape > USUAL_SHAPES.widest);
        }}
      />
    </span>
  );
}

function DrawnCover({ id, title, authors, language }: ShelfBook): ReactNode {
  const words = fitWords({ title, authors });
  return (
    // The language of the book, which can be another one than that of the app: a long word is divided by its rules.
    <span className={`library-drawn library-drawn--${String(chooseField(id))}`} lang={language}>
      <span className={`library-drawn-title library-drawn-title--${words.size}`}>
        {words.title}
      </span>
      {words.authors !== "" && <span className="library-drawn-authors">{words.authors}</span>}
    </span>
  );
}
