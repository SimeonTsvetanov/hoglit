// One year: its numbers and its twelve months, each as large as its hours.
import type { ReadingRecords } from "@app/core/metrics";
import type { ReactNode } from "react";
import { openScreen, useHasScreen } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import {
  fillText,
  useLanguage,
  useSayCount,
  useWords,
  writeCount,
  writeMonth,
  writeSeconds,
  writeShortMonth,
} from "../../../shell/words/index.ts";
import {
  daysOfYear,
  type MonthOfYear,
  monthsOf,
  neighboursOfYear,
  summarise,
  yearOf,
} from "../periods.ts";
import { statsWords } from "../words.ts";
import { dotSize } from "./dot-size.ts";
import { EarlierLater } from "./earlier-later.tsx";
import { MoreAboutTime } from "./month-panel.tsx";
import { SummaryLine } from "./summary-line.tsx";
import { useSwipe } from "./use-swipe.ts";
import "./year-panel.css";

const SECONDS_PER_HOUR = 3_600;
/** Less than a minute is no month with a book. */
const LEAST_SECONDS = 60;
/** More marks than these say no more than a row of them. The number itself is in the name of the button. */
const MOST_MARKS = 5;

interface YearPanelProps {
  readonly records: ReadingRecords;
  /** Any month of the year that is shown. */
  readonly month: string;
  /** Goes to another year. */
  readonly onChoose: (month: string) => void;
  readonly onOpenMonth: (month: string) => void;
}

/** Draws the year. A tap on a month opens it. */
export function YearPanel({ records, month, onChoose, onOpenMonth }: YearPanelProps): ReactNode {
  const say = useWords(statsWords);
  const hasPicture = useHasScreen("sheet.year");
  const neighbours = neighboursOfYear(records, month);
  const swipe = useSwipe((way) => {
    const next = neighbours[way];
    if (next !== undefined) onChoose(next);
  });
  const year = yearOf(month);
  const summary = summarise(records, daysOfYear(year));
  return (
    <>
      <SummaryLine summary={summary} />
      <ul className="stats-year" {...swipe}>
        {monthsOf(records, year).map((one) => (
          <li key={one.month}>
            <Month of={one} onOpen={onOpenMonth} />
          </li>
        ))}
      </ul>
      <EarlierLater period="year" neighbours={neighbours} onChoose={onChoose} />
      <p className="stats-more">{say(summary.daysWithBook > 0 ? "year.legend" : "year.empty")}</p>
      <MoreAboutTime summary={summary} />
      {hasPicture && summary.daysWithBook > 0 && (
        <Button
          onClick={() => {
            openScreen("sheet.year");
          }}
        >
          {say("year.picture")}
        </Button>
      )}
    </>
  );
}

interface MonthProps {
  readonly of: MonthOfYear;
  readonly onOpen: (month: string) => void;
}

function Month({ of: { month, seconds, booksFinished, size }, onOpen }: MonthProps): ReactNode {
  const say = useWords(statsWords);
  const sayCount = useSayCount(statsWords);
  const [language] = useLanguage();
  const name = <span className="stats-month-name">{writeShortMonth(month, language)}</span>;
  if (seconds < LEAST_SECONDS && booksFinished === 0) {
    return <span className="stats-month">{name}</span>;
  }
  const values = { month: writeMonth(month, language), time: writeSeconds(seconds, language) };
  const hours = Math.round(seconds / SECONDS_PER_HOUR);
  return (
    <button
      type="button"
      className={`stats-month stats-month--book ${dotSize(size)}`}
      aria-label={fillText(
        booksFinished > 0 ? sayCount("year.finishedMonth", booksFinished) : say("year.month"),
        values,
      )}
      onClick={() => {
        onOpen(month);
      }}
    >
      <span className="stats-hours">
        {hours === 0 ? say("year.underHour") : writeCount(hours, language)}
      </span>
      {name}
      <span className="stats-marks">
        {Array.from({ length: Math.min(booksFinished, MOST_MARKS) }, (_, index) => (
          <span key={index} className="stats-finished-mark" />
        ))}
      </span>
    </button>
  );
}
