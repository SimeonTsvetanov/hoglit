// The one line below the page: how long to the end of the chapter, and how much of the book is read.
import type { ReactNode, Ref } from "react";
import { fillText, useSayCount, useSayPercent, useWords } from "../../../shell/words/index.ts";
import type { Position } from "../describe-position.ts";
import { readerWords } from "../words.ts";
import "./quiet-line.css";

interface QuietLineProps {
  readonly ref: Ref<HTMLButtonElement>;
  /** Missing until the first page is there. */
  readonly position: Position | undefined;
  readonly hasBars: boolean;
  readonly onToggleBars: () => void;
}

/**
 * Draws the line. It is a button too, that shows and hides the bars: a tap in the middle of the page does the same, but keys and
 * a screen reader have no middle.
 */
export function QuietLine({ ref, position, hasBars, onToggleBars }: QuietLineProps): ReactNode {
  const say = useWords(readerWords);
  const sayPercent = useSayPercent();
  const percent = position?.percent;
  const hasNumbers = position?.minutesLeft !== undefined || percent !== undefined;
  return (
    <button
      ref={ref}
      type="button"
      className="reader-line"
      aria-expanded={hasBars}
      onClick={onToggleBars}
    >
      <span>{position && <TimeLeft {...position} />}</span>
      <span className={hasNumbers ? "reader-heard" : "reader-line-name"}>{say("bars")}</span>
      <span>{percent !== undefined && sayPercent(percent)}</span>
    </button>
  );
}

/** Says it in a sentence, and on a page that is too narrow for that in short: a second line would move the text. */
function TimeLeft({ minutesLeft, nextEnd }: Position): ReactNode {
  const say = useWords(readerWords);
  const sayCount = useSayCount(readerWords);
  if (minutesLeft === undefined) return null;
  return (
    <>
      <span className="reader-line-whole">
        {sayCount(nextEnd === "chapter" ? "chapterEnd" : "bookEnd", minutesLeft)}
      </span>
      <span className="reader-line-short">
        {fillText(say("minutes"), { count: String(minutesLeft) })}
      </span>
    </>
  );
}
