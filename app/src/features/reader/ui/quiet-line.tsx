// The one line below the page: how long to the end of the chapter, and how much of the book is read. While the bars are shown
// it has the ways to the two sheets at its ends.
import type { ReactNode, Ref } from "react";
import { type ScreenName, useHasScreen } from "../../../shell/layers/index.ts";
import { Icon, type IconName } from "../../../shell/look/index.ts";
import { fillText, useSayCount, useSayPercent, useWords } from "../../../shell/words/index.ts";
import type { Position } from "../describe-position.ts";
import { readerWords } from "../words.ts";
import "./quiet-line.css";

interface QuietLineProps {
  readonly ref: Ref<HTMLButtonElement>;
  /** Missing until the first page is there. */
  readonly position: Position | undefined;
  readonly hasBars: boolean;
  /** Stands beside the line and takes most of its room, as long as the bars are hidden. */
  readonly beside?: ReactNode;
  readonly onToggleBars: () => void;
  readonly onOpen: (sheet: ScreenName) => void;
}

/** A large and a small letter: the drawing for the look of the text. */
const LETTERS =
  "M2.5 18.5L7.5 6l5 12.5M4.2 14.5h6.6M21 11.5v7M21 15a3.2 3.5 0 1 1-6.4 0A3.2 3.5 0 0 1 21 15z";

/**
 * Draws the line. It is a button too, that shows and hides the bars: a tap in the middle of the page does the same, but keys and
 * a screen reader have no middle.
 */
export function QuietLine({
  ref,
  position,
  hasBars,
  beside,
  onToggleBars,
  onOpen,
}: QuietLineProps): ReactNode {
  const say = useWords(readerWords);
  const sayPercent = useSayPercent();
  const hasText = useHasScreen("sheet.text");
  const percent = position?.percent;
  const hasNumbers =
    position?.minutesLeft !== undefined || position?.page !== undefined || percent !== undefined;
  return (
    <div className="reader-foot" data-bars={hasBars} data-is-shared={beside !== undefined}>
      {hasBars && (
        <SheetButton icon="list" text={say("contents")} sheet="sheet.contents" onOpen={onOpen} />
      )}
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
      {!hasBars && beside}
      {hasBars && hasText && (
        <SheetButton
          icon={LETTERS}
          text={say(position?.page === undefined ? "text" : "pages")}
          sheet="sheet.text"
          onOpen={onOpen}
        />
      )}
    </div>
  );
}

interface SheetButtonProps extends Pick<QuietLineProps, "onOpen"> {
  readonly icon: IconName;
  readonly text: string;
  readonly sheet: ScreenName;
}

/** A drawing with its word below it, as in the bar of a phone. */
function SheetButton({ icon, text, sheet, onOpen }: SheetButtonProps): ReactNode {
  return (
    <button
      type="button"
      className="reader-sheet-button"
      onClick={() => {
        onOpen(sheet);
      }}
    >
      <Icon name={icon} />
      <span>{text}</span>
    </button>
  );
}

/** Says how long it takes, or in a comic which page it is. The time is said in a sentence, and on a page that is too narrow for that in short: a second line would move the text. */
function TimeLeft({ minutesLeft, nextEnd, page }: Position): ReactNode {
  const say = useWords(readerWords);
  const sayCount = useSayCount(readerWords);
  if (page !== undefined) {
    const { number, last, count } = page;
    const numbers = { page: String(number), last: String(last), count: String(count) };
    return fillText(say(number === last ? "page" : "spread"), numbers);
  }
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
