// The cover that the app draws for a book without a picture: its title, its author, a sun and two hills. Its styles are in drawn-cover.css.
import type { ReactNode } from "react";
import { chooseField, type CoverText, fitWords } from "../drawn-cover.ts";

interface DrawnCoverProps extends CoverText {
  /** Decides the colour, so that a book always has the same one. */
  readonly id: string;
  /** The language of the book, which can be another one than that of the app: a long word is divided by its rules. */
  readonly language?: string | undefined;
}

/**
 * Draws the cover. It fills the box around it, which is a flex box in a column, has the shape of a cover and is the container
 * `cover`: the letters grow with it. It is made of spans, because it can stand in a button.
 */
export function DrawnCover({ id, title, authors, language }: DrawnCoverProps): ReactNode {
  const words = fitWords({ title, authors });
  return (
    <span className={`drawn-cover drawn-cover--${String(chooseField(id))}`} lang={language}>
      <span className={`drawn-cover-title drawn-cover-title--${words.size}`}>{words.title}</span>
      {words.authors !== "" && <span className="drawn-cover-authors">{words.authors}</span>}
    </span>
  );
}
