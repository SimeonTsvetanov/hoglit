// What a month and a year show. Only numbers that are free (docs/ARCHITECTURE.md §5).
import {
  booksOn,
  type Days,
  daysOfMonth,
  daysThatCount,
  firstDayOf,
  measure,
  measureByDay,
  measureByMonth,
  type MetricId,
  moveMonth,
  type ReadingRecords,
  weekdayOf,
} from "@app/core/metrics";

/** From here on a dot is as large as it gets: two hours in one day. */
const LARGEST_DAY_SECONDS = 7_200;
const DAYS_PER_WEEK = 7;
const MONTHS_PER_YEAR = 12;

/** The numbers of a month or a year. */
export interface Summary {
  readonly seconds: number;
  /** The part of them that was listening. */
  readonly heardSeconds: number;
  readonly daysWithBook: number;
  /** Out of how many: from the first day of use to today. */
  readonly daysThatCount: number;
  readonly booksFinished: number;
  /** The hour with the most reading. `undefined` before the first session. */
  readonly hour: number | undefined;
}

/** One day of the calendar. */
export interface CalendarDay {
  /** YYYY-MM-DD. */
  readonly day: string;
  readonly seconds: number;
  readonly hasBook: boolean;
  readonly hasFinishedBook: boolean;
  /** How large its dot is, from 0 to 1. */
  readonly size: number;
}

/** What a tap on a day says. */
export interface DayStory {
  readonly day: string;
  readonly seconds: number;
  readonly heardSeconds: number;
  /** The titles, the one with the most time first. */
  readonly titles: readonly string[];
}

/** One month of the year. */
export interface MonthOfYear {
  /** YYYY-MM. */
  readonly month: string;
  readonly seconds: number;
  readonly booksFinished: number;
  /** Beside the longest month of the same year, from 0 to 1. */
  readonly size: number;
}

/** Returns the month of a day. */
export const monthOf = (day: string): string => day.slice(0, "YYYY-MM".length);

/** Returns the year of a day or of a month. */
export const yearOf = (day: string): string => day.slice(0, "YYYY".length);

/** Returns the days of a year, YYYY. */
export const daysOfYear = (year: string): Days => ({ from: `${year}-01-01`, to: `${year}-12-31` });

/** Adds up what a month or a year shows above its picture. */
export function summarise(records: ReadingRecords, days: Days): Summary {
  const ask = (id: MetricId): number => measure(id, records, { days }) ?? 0;
  return {
    seconds: ask("time.total"),
    heardSeconds: ask("time.listened"),
    daysWithBook: ask("days.active"),
    daysThatCount: daysThatCount(records, days),
    booksFinished: ask("books.finished"),
    hour: measure("hour.favourite", records, { days }),
  };
}

/** Divides a month into weeks from Monday to Sunday. Where another month has its days, there is `undefined`. */
export function weeksOf(
  records: ReadingRecords,
  month: string,
): readonly (readonly (CalendarDay | undefined)[])[] {
  const days = daysOfMonth(month);
  const seconds = measureByDay("time.total", records, days);
  const active = measureByDay("days.active", records, days);
  const finished = measureByDay("books.finished", records, days);
  const before = weekdayOf(days.from);
  const cells = Array.from({ length: before + Number(days.to.slice(-2)) }, (_, index) => {
    if (index < before) return undefined;
    const day = `${month}-${String(index - before + 1).padStart(2, "0")}`;
    const ofDay = seconds.get(day) ?? 0;
    return {
      day,
      seconds: ofDay,
      hasBook: active.get(day) === 1,
      hasFinishedBook: (finished.get(day) ?? 0) > 0,
      size: Math.sqrt(Math.min(1, ofDay / LARGEST_DAY_SECONDS)), // twice the time, twice the area
    };
  });
  return Array.from({ length: Math.ceil(cells.length / DAYS_PER_WEEK) }, (_, week) =>
    Array.from({ length: DAYS_PER_WEEK }, (_, weekday) => cells[week * DAYS_PER_WEEK + weekday]),
  );
}

/** Tells what was read on a day. */
export function tellDay(records: ReadingRecords, day: string): DayStory {
  const days = { from: day, to: day };
  const titleOf = new Map(records.books.map(({ id, title }) => [id, title]));
  return {
    day,
    seconds: measure("time.total", records, { days }) ?? 0,
    heardSeconds: measure("time.listened", records, { days }) ?? 0,
    titles: booksOn(records, days).flatMap((bookId) => titleOf.get(bookId) ?? []),
  };
}

/** Lists the twelve months of a year, YYYY. */
export function monthsOf(records: ReadingRecords, year: string): readonly MonthOfYear[] {
  const days = daysOfYear(year);
  const seconds = measureByMonth("time.total", records, days);
  const finished = measureByMonth("books.finished", records, days);
  const longest = Math.max(1, ...[...seconds.values()].map((one = 0) => one));
  return Array.from({ length: MONTHS_PER_YEAR }, (_, index) => {
    const month = moveMonth(`${year}-01`, index);
    const ofMonth = seconds.get(month) ?? 0;
    return {
      month,
      seconds: ofMonth,
      booksFinished: finished.get(month) ?? 0,
      size: Math.sqrt(ofMonth / longest),
    };
  });
}

/** The month or year before and after. `undefined`: one cannot go there. */
export interface Neighbours {
  readonly earlier: string | undefined;
  readonly later: string | undefined;
}

/** Returns the months to which one can go: not before the first day of use, and not beyond today. */
export function neighboursOfMonth(records: ReadingRecords, month: string): Neighbours {
  return {
    earlier: month > monthOf(firstDayOf(records)) ? moveMonth(month, -1) : undefined,
    later: month < monthOf(records.today) ? moveMonth(month, 1) : undefined,
  };
}

/** The same for the year of a month. Each answer is a month in that year, the nearest that one can open. */
export function neighboursOfYear(records: ReadingRecords, month: string): Neighbours {
  const [first, last] = [monthOf(firstDayOf(records)), monthOf(records.today)];
  const [before, after] = [moveMonth(month, -MONTHS_PER_YEAR), moveMonth(month, MONTHS_PER_YEAR)];
  const [earlier, later] = [before < first ? first : before, after > last ? last : after];
  return {
    earlier: yearOf(month) > yearOf(first) ? earlier : undefined,
    later: yearOf(month) < yearOf(last) ? later : undefined,
  };
}
