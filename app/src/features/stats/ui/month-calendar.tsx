// The calendar of a month. A day with a book has a dot, a longer day a larger one, and days in a row hold together.
import type { ReactNode } from "react";
import {
  fillText,
  useLanguage,
  useWords,
  writeDay,
  writeSeconds,
  writeWeekdays,
} from "../../../shell/words/index.ts";
import type { CalendarDay } from "../periods.ts";
import { statsWords } from "../words.ts";
import { dotSize } from "./dot-size.ts";
import "./month-calendar.css";

interface MonthCalendarProps {
  readonly weeks: readonly (readonly (CalendarDay | undefined)[])[];
  readonly today: string;
  /** The day that is told below. */
  readonly shown: string | undefined;
  readonly onTap: (day: string) => void;
}

/** Draws the month as a table: a screen reader then says the day of the week with each day. */
export function MonthCalendar({ weeks, today, shown, onTap }: MonthCalendarProps): ReactNode {
  const [language] = useLanguage();
  return (
    <table className="stats-calendar">
      <thead>
        <tr>
          {writeWeekdays(language).map(({ short, long }) => (
            <th key={long} scope="col" abbr={long}>
              {short}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week, row) => (
          <tr key={week.find((one) => one !== undefined)?.day}>
            {week.map((one, column) =>
              one === undefined ? (
                <td key={`${String(row)} ${String(column)}`} />
              ) : (
                <td
                  key={one.day}
                  className={
                    one.hasBook && week[column + 1]?.hasBook === true ? "stats-joined" : undefined
                  }
                >
                  <Day
                    of={one}
                    isToday={one.day === today}
                    isShown={one.day === shown}
                    onTap={onTap}
                  />
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface DayProps {
  readonly of: CalendarDay;
  readonly isToday: boolean;
  readonly isShown: boolean;
  readonly onTap: (day: string) => void;
}

/** A day without a book is only its number: nothing says that something is missing. */
function Day({ of, isToday, isShown, onTap }: DayProps): ReactNode {
  const say = useWords(statsWords);
  const [language] = useLanguage();
  const number = String(Number(of.day.slice(-2)));
  if (!of.hasBook) {
    return (
      <span className="stats-day" aria-current={isToday ? "date" : undefined}>
        <span className="stats-number">{number}</span>
      </span>
    );
  }
  const values = { day: writeDay(of.day, language), time: writeSeconds(of.seconds, language) };
  const label = fillText(say(of.hasFinishedBook ? "calendar.finishedDay" : "calendar.day"), values);
  return (
    <button
      type="button"
      className={`stats-day stats-day--book ${dotSize(of.size)}${of.hasFinishedBook ? " stats-day--finished" : ""}`}
      aria-label={label}
      aria-current={isToday ? "date" : undefined}
      aria-pressed={isShown}
      onClick={() => {
        onTap(of.day);
      }}
    >
      <span className="stats-number">{number}</span>
    </button>
  );
}
