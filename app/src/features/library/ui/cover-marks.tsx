// What stands on a cover of the shelf: how far the book is read, and whether it is a recording.
import type { ReactNode } from "react";
import { Icon } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import { libraryWords } from "../words.ts";
import { useSayState } from "./book-state.tsx";
import "./cover-marks.css";

/** Returns the `id` of the marks, by which the cover button is described. */
export const marksId = (bookId: string): string => `marks-${bookId}`;

/**
 * Draws them at the lower edge of the cover: the sign of a recording or of a finished book, and the line. A new book has no mark for the
 * eye: on a shelf full of new books it would stand on every cover. How far one is read says the line, and the sheet of the book
 * in numbers. A screen reader hears all of it.
 */
export function CoverMarks({
  book: { id, reading, medium },
}: {
  readonly book: ShelfBook;
}): ReactNode {
  const say = useWords(libraryWords);
  const state = useSayState()({ reading, medium });
  const percent = reading.state === "started" ? reading.percent : undefined;
  const isHeard = medium === "audio";
  const isFinished = reading.state === "finished";
  const hasMark = isHeard || isFinished;
  return (
    <span id={marksId(id)}>
      {hasMark && (
        <span className="library-mark" aria-hidden="true">
          {isHeard && <Icon name="headphones" />}
          {isFinished && <Icon name="tick" />}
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
