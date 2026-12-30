// What the picture of a year says. Only numbers: no title, no author.
import { measure, measureByMonth, moveMonth, type ReadingRecords } from "@app/core/metrics";

const SECONDS_PER_HOUR = 3_600;
const MONTHS_PER_YEAR = 12;
/** More years than these have no room beside each other. */
const MOST_YEARS = 3;

/** One year with books. */
export interface YearNumbers {
  /** YYYY. */
  readonly year: string;
  /** Whole hours, unless it was less than one. */
  readonly seconds: number;
  readonly days: number;
  readonly books: number;
  /** The most days with a book one after the other. */
  readonly row: number;
  /** The seconds of each month, from January on. */
  readonly months: readonly number[];
}

const yearOf = (day: string): string => day.slice(0, "YYYY".length);

/** Lists the last years in which something was read, the newest first. */
export function yearsWithBooks({ sessions }: Pick<ReadingRecords, "sessions">): readonly string[] {
  const years = new Set(sessions.map(({ day }) => yearOf(day)));
  return [...years].toSorted().toReversed().slice(0, MOST_YEARS);
}

/** Chooses the year that is shown first: in January the one that has just ended, because that is the one to tell of. */
export function yearToTell(years: readonly string[], today: string): string | undefined {
  const isJanuary = today.slice("YYYY-".length, "YYYY-MM".length) === "01";
  const before = years.find((year) => year < yearOf(today));
  return isJanuary && before !== undefined ? before : years[0];
}

/** Adds up a year, YYYY. */
export function numbersOf(records: ReadingRecords, year: string): YearNumbers {
  const days = { from: `${year}-01-01`, to: `${year}-12-31` };
  const seconds = measure("time.total", records, { days }) ?? 0;
  const byMonth = measureByMonth("time.total", records, days);
  return {
    year,
    seconds: seconds < SECONDS_PER_HOUR ? seconds : seconds - (seconds % SECONDS_PER_HOUR),
    days: measure("days.active", records, { days }) ?? 0,
    books: measure("books.finished", records, { days }) ?? 0,
    row: measure("days.longestRow", records, { days }) ?? 0,
    months: Array.from(
      { length: MONTHS_PER_YEAR },
      (_, index) => byMonth.get(moveMonth(`${year}-01`, index)) ?? 0,
    ),
  };
}
