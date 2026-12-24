// How far a book is read: a bar with the per cent, and what is left where the app knows it.
import type { ReactNode } from "react";
import { fillText, useLanguage, useSayPercent, useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import { libraryWords } from "../words.ts";
import { writeLength } from "../write-length.ts";
import "./book-state.css";

type StateProps = Pick<ShelfBook, "reading" | "medium">;

/** Says "New", "24%" or "Finished", and "Started" while nobody has counted how long the book is. */
export function useSayState(): (book: StateProps) => string {
  const say = useWords(libraryWords);
  const sayPercent = useSayPercent();
  return ({ reading, medium }) => {
    if (reading.state === "new") return say("book.new");
    if (reading.state === "finished") {
      return say(medium === "audio" ? "book.heard" : "book.finished");
    }
    return reading.percent === undefined ? say("book.started") : sayPercent(reading.percent);
  };
}

/** Draws the bar and its line. A book that is new or finished has only the word. */
export function BookState({ reading, medium }: StateProps): ReactNode {
  const say = useWords(libraryWords);
  const sayState = useSayState();
  const [language] = useLanguage();
  const { percent, secondsLeft } =
    reading.state === "started" ? reading : { percent: undefined, secondsLeft: undefined };
  return (
    <div className="library-state">
      {percent !== undefined && (
        // Hidden from a screen reader, which finds the same number in the words below.
        <progress className="library-state-bar" value={percent} max={100} aria-hidden="true" />
      )}
      <p className="library-state-words">
        <span>{sayState({ reading, medium })}</span>
        {secondsLeft !== undefined && (
          <span>{fillText(say("book.left"), { time: writeLength(secondsLeft, language) })}</span>
        )}
      </p>
    </div>
  );
}
