// One month: its numbers, its calendar, and what a tapped day holds.
import { daysOfMonth, type ReadingRecords } from "@app/core/metrics";
import { type ReactNode, useState } from "react";
import {
  fillText,
  useLanguage,
  useWords,
  writeHour,
  writeSeconds,
} from "../../../shell/words/index.ts";
import { monthOf, neighboursOfMonth, type Summary, summarise, weeksOf } from "../periods.ts";
import { statsWords } from "../words.ts";
import { DayLine } from "./day-line.tsx";
import { EarlierLater } from "./earlier-later.tsx";
import { MonthCalendar } from "./month-calendar.tsx";
import { SummaryLine } from "./summary-line.tsx";
import { useSwipe } from "./use-swipe.ts";

/** Less than a minute of listening is not worth a sentence. */
const LEAST_SECONDS = 60;

interface MonthPanelProps {
  readonly records: ReadingRecords;
  /** YYYY-MM. */
  readonly month: string;
  readonly onChoose: (month: string) => void;
}

/** Draws the month. Today, when it has a book already, is the day that is told first. */
export function MonthPanel({ records, month, onChoose }: MonthPanelProps): ReactNode {
  const [told, setTold] = useState<string>();
  const tapped = told !== undefined && monthOf(told) === month ? told : undefined; // a day of this month, or none
  const neighbours = neighboursOfMonth(records, month);
  const swipe = useSwipe((way) => {
    const next = neighbours[way];
    if (next !== undefined) onChoose(next);
  });
  const summary = summarise(records, daysOfMonth(month));
  const weeks = weeksOf(records, month);
  const today = weeks.flat().find((one) => one?.day === records.today);
  const shown = tapped ?? (today?.hasBook === true ? records.today : undefined);
  return (
    <>
      <SummaryLine summary={summary} />
      <div className="stats-swiped" {...swipe}>
        <MonthCalendar weeks={weeks} today={records.today} shown={shown} onTap={setTold} />
      </div>
      <EarlierLater period="month" neighbours={neighbours} onChoose={onChoose} />
      <DayLine records={records} day={shown} hasDays={summary.daysWithBook > 0} />
      <MoreAboutTime summary={summary} />
    </>
  );
}

/** The usual hour, and how much of the time was listening. */
export function MoreAboutTime({ summary }: { readonly summary: Summary }): ReactNode {
  const say = useWords(statsWords);
  const [language] = useLanguage();
  const { daysWithBook, hour, heardSeconds, seconds } = summary;
  if (daysWithBook === 0) return null;
  const time = writeSeconds(heardSeconds, language);
  return (
    <>
      {hour !== undefined && (
        <p className="stats-more">
          {fillText(say("summary.hour"), { hour: writeHour(hour, language) })}
        </p>
      )}
      {heardSeconds >= LEAST_SECONDS && heardSeconds < seconds && (
        <p className="stats-more">{fillText(say("summary.heard"), { time })}</p>
      )}
    </>
  );
}
