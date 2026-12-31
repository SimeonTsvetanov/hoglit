// The day on which it was: the calendar of a month, back to the year before last and further. A touch on a day goes on to the hour.
import type { Session, Stored } from "@app/core/contracts";
import { moveMonth, weeksOfMonth } from "@app/core/metrics";
import { type ReactNode, useState } from "react";
import { IconButton } from "../../../shell/look/index.ts";
import {
  useLanguage,
  useWords,
  writeDay,
  writeMonth,
  writeWeekdays,
} from "../../../shell/words/index.ts";
import { byHandWords } from "./by-hand-words.ts";
import "./day-view.css";

/** So far back it goes, in months. */
const MONTHS_BACK = 120;
const monthOf = (day: string): string => day.slice(0, "YYYY-MM".length);

interface DayViewProps {
  readonly records: { readonly sessions: readonly Stored<Session>[]; readonly today: string };
  readonly chosen: string;
  readonly onChoose: (day: string) => void;
}

/** Draws the calendar. Days with a book have a dot, so that nobody writes down an evening twice. */
export function DayView({ records, chosen, onChoose }: DayViewProps): ReactNode {
  const { sessions, today } = records;
  const [month, setMonth] = useState(() => monthOf(chosen));
  const daysWithBook = new Set(sessions.map(({ day }) => day));
  return (
    <div className="hand-calendar">
      <MonthHead month={month} last={monthOf(today)} onChoose={setMonth} />
      <table>
        <Weekdays />
        <tbody>
          {weeksOfMonth(month).map((week) => (
            <tr key={week.find((day) => day !== undefined)}>
              {week.map((day, weekday) => (
                <td key={day ?? `none ${String(weekday)}`}>
                  {day !== undefined && (
                    <Day
                      day={day}
                      today={today}
                      isChosen={day === chosen}
                      hasBook={daysWithBook.has(day)}
                      onChoose={onChoose}
                    />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface MonthHeadProps {
  readonly month: string;
  /** The month of today: nothing was read in a later one. */
  readonly last: string;
  readonly onChoose: (month: string) => void;
}

function MonthHead({ month, last, onChoose }: MonthHeadProps): ReactNode {
  const say = useWords(byHandWords);
  const [language] = useLanguage();
  return (
    <div className="hand-month">
      <IconButton
        icon="back"
        label={say("month.earlier")}
        disabled={month <= moveMonth(last, -MONTHS_BACK)}
        onClick={() => {
          onChoose(moveMonth(month, -1));
        }}
      />
      <strong role="status">{writeMonth(month, language, true)}</strong>
      <IconButton
        icon="onward"
        label={say("month.later")}
        disabled={month >= last}
        onClick={() => {
          onChoose(moveMonth(month, 1));
        }}
      />
    </div>
  );
}

function Weekdays(): ReactNode {
  const [language] = useLanguage();
  return (
    <thead>
      <tr>
        {writeWeekdays(language).map(({ short, long }) => (
          <th key={long} scope="col" abbr={long}>
            {short}
          </th>
        ))}
      </tr>
    </thead>
  );
}

interface DayProps {
  readonly day: string;
  readonly today: string;
  readonly isChosen: boolean;
  readonly hasBook: boolean;
  readonly onChoose: (day: string) => void;
}

function Day({ day, today, isChosen, hasBook, onChoose }: DayProps): ReactNode {
  const [language] = useLanguage();
  return (
    <button
      type="button"
      className="hand-day"
      data-has-book={hasBook}
      aria-label={writeDay(day, language)}
      aria-current={day === today ? "date" : undefined}
      aria-pressed={isChosen}
      disabled={day > today}
      onClick={() => {
        onChoose(day);
      }}
    >
      <span>{Number(day.slice(-2))}</span>
    </button>
  );
}
