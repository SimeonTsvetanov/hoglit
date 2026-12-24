// The month on the wall calendar: where each day stands, and how large its dot is.
import { measureByDay, type ReadingRecords, weekOf } from "@app/core/metrics";

/** One day of this month. */
export interface MonthDay {
  /** 1 to 31. */
  readonly date: number;
  /** 0 for Monday to 6 for Sunday. */
  readonly column: number;
  readonly row: number;
  /** From 0 to 1 for a day with a book, more for a longer one; `undefined` for a day without. */
  readonly share: number | undefined;
}

/** A day counts from its first minute on, as in `core.metrics`. */
const LEAST_SECONDS = 60;
/** From here on a dot does not grow any more. */
const LONG_DAY_SECONDS = 45 * 60;
const DAYS_PER_WEEK = 7;

const dayOf = (month: string, date: number): string => `${month}-${String(date).padStart(2, "0")}`;

/** Returns 0 for Monday to 6 for Sunday. */
function columnOf(day: string): number {
  const monday = weekOf(day).from;
  return Math.round((Date.parse(day) - Date.parse(monday)) / 86_400_000);
}

/** Lists the days of the month in which `records.today` lies. */
export function daysOfMonth(records: ReadingRecords): readonly MonthDay[] {
  const month = records.today.slice(0, 7);
  const [year = 0, number = 1] = month.split("-").map(Number);
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const before = columnOf(dayOf(month, 1));
  const ofMonth = records.sessions.filter(({ day }) => day.startsWith(month));
  const seconds = measureByDay("time.total", { ...records, sessions: ofMonth });
  return Array.from({ length }, (_, index) => {
    const spent = seconds.get(dayOf(month, index + 1)) ?? 0;
    return {
      date: index + 1,
      column: (before + index) % DAYS_PER_WEEK,
      row: Math.floor((before + index) / DAYS_PER_WEEK),
      share: spent < LEAST_SECONDS ? undefined : Math.min(1, spent / LONG_DAY_SECONDS),
    };
  });
}
