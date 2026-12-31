// What stands on a cover of the shelf: how far the book is read, and whether it is a recording.
import type { ReactNode } from "react";
import { Icon } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import { placeId } from "../open-book.ts";
import { libraryWords } from "../words.ts";
import { useSayState } from "./book-state.tsx";
import { Paw } from "./paw.tsx";
import "./cover-marks.css";

/** Returns the `id` of the marks, by which the cover button is described. */
export const marksId = (bookId: string, shelfId?: string): string =>
  `marks-${placeId(bookId, shelfId)}`;

/**
 * Draws the sign of a recording at the top, in its place the golden ribbon with a paw once the book is finished, and the line at
 * the lower edge. A new book has no mark for the eye: on a shelf full of new books it would stand on every cover. How far one is
 * read says the line, and the sheet of the book in numbers. A screen reader hears all of it.
 */
export function CoverMarks({
  book: { id, reading, medium },
  shelfId,
}: {
  readonly book: ShelfBook;
  readonly shelfId?: string | undefined;
}): ReactNode {
  const say = useWords(libraryWords);
  const state = useSayState()({ reading, medium });
  const percent = reading.state === "started" ? reading.percent : undefined;
  const isHeard = medium === "audio";
  const isFinished = reading.state === "finished";
  return (
    <span id={marksId(id, shelfId)}>
      {isHeard && !isFinished && (
        <span className="library-mark" aria-hidden="true">
          <Icon name="headphones" />
        </span>
      )}
      {isFinished && (
        <span className="library-read" aria-hidden="true">
          <Paw />
        </span>
      )}
      <span className="library-unseen">
        {isHeard && <>{say("book.audiobook")}, </>}
        {state}
      </span>
      {percent !== undefined && (
        <progress className="library-marks-line" value={percent} max={100} aria-hidden="true" />
      )}
    </span>
  );
}
