// The days with a book, and what they add up to: weeks, months, seasons and years.
import {
  countDays,
  daysOfMonth,
  measureByDay,
  numberOfDay,
  type ReadingRecords,
  weekdayOf,
} from "../metrics/index.ts";

/** Lists the days with a book, each once and in order: the same that the calendar of the app shows. */
export function daysWithBookIn(records: ReadingRecords): readonly string[] {
  return [...measureByDay("days.active", records)]
    .filter(([, count]) => count === 1)
    .map(([day]) => day)
    .toSorted();
}

const DAYS_PER_WEEK = 7;
/** The number of Saturday, when Monday is 0. */
const SATURDAY = 5;

/** Counts the weeks from Monday to Sunday without a gap, and those with a book on both days of the weekend. */
export function weeksOf(days: readonly string[]): { full: number; fullWeekends: number } {
  const weeks = [...Map.groupBy(days, (day) => numberOfDay(day) - weekdayOf(day)).values()];
  return {
    full: weeks.filter(({ length }) => length === DAYS_PER_WEEK).length,
    fullWeekends: weeks.filter(
      (week) => week.filter((day) => weekdayOf(day) >= SATURDAY).length === 2,
    ).length,
  };
}

/** Finds the most days that a month had, and counts the months without a gap. */
export function monthsOf(days: readonly string[]): { best: number; whole: number } {
  const months = [...Map.groupBy(days, (day) => day.slice(0, "YYYY-MM".length))];
  return {
    best: Math.max(0, ...months.map(([, { length }]) => length)),
    whole: months.filter(([month, { length }]) => length === countDays(daysOfMonth(month))).length,
  };
}

/** So many days make a season one in which somebody has read. */
const DAYS_FOR_SEASON = 10;
const MONTHS_PER_SEASON = 3;

/** Counts the seasons, at most four, with enough days with a book. Those of several years add up. */
export function seasonsOf(days: readonly string[]): number {
  // December and the two months after it belong together, so the months are counted from it.
  const seasonOf = (day: string): number =>
    Math.floor((Number(day.slice("YYYY-".length, "YYYY-MM".length)) % 12) / MONTHS_PER_SEASON);
  return [...Map.groupBy(days, seasonOf).values()].filter(({ length }) => length >= DAYS_FOR_SEASON)
    .length;
}

/** Counts the whole years between the first and the last day with a book. */
export function yearsBetween(days: readonly string[]): number {
  const [first, last] = [days[0], days.at(-1)];
  if (first === undefined || last === undefined) return 0;
  const years = Number(last.slice(0, 4)) - Number(first.slice(0, 4));
  return last.slice(4) >= first.slice(4) ? years : years - 1;
}
