// The day on which it was: the calendar of a month, back to the year before last and further. A touch on a day goes on to the hour.
import type { Session, Stored } from "@app/core/contracts";
import { moveMonth, weeksOfMonth } from "@app/core/metrics";
import { type ReactNode, useState } from "react";
import { IconButton } from "../../../shell/look/index.ts";
import {
  fillText,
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
  const say = useWords(byHandWords);
  const { sessions, today } = records;
  const [month, setMonth] = useState(() => monthOf(chosen));
  const daysWithBook = new Set(sessions.map(({ day }) => day));
  return (
    <div className="hand-calendar">
      <MonthHead month={month} last={monthOf(today)} onChoose={setMonth} />
      <div className="hand-weeks">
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
      <p aria-hidden="true">{say("day.dot")}</p>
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
  const isFirst = month <= moveMonth(last, -MONTHS_BACK);
  const isLast = month >= last;
  return (
    <div className="hand-month">
      <strong role="status">{writeMonth(month, language, true)}</strong>
      <IconButton
        icon="back"
        label={say("month.earlier")}
        aria-disabled={isFirst}
        onClick={() => {
          if (!isFirst) onChoose(moveMonth(month, -1));
        }}
      />
      <IconButton
        icon="onward"
        label={say("month.later")}
        aria-disabled={isLast}
        onClick={() => {
          if (!isLast) onChoose(moveMonth(month, 1));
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
  const say = useWords(byHandWords);
  const [language] = useLanguage();
  const name = writeDay(day, language);
  return (
    <button
      type="button"
      className="hand-day"
      data-has-book={hasBook}
      aria-label={hasBook ? fillText(say("day.withBook"), { day: name }) : name}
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
