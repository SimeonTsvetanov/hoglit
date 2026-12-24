// From which day on days are counted: nobody is told of days before the app was there (docs/SPEC.md, S-065).
import { countDays, type Days } from "./calendar.ts";
import type { ReadingRecords } from "./records.ts";

/**
 * Returns the first day of use: that of the first session or fact, such as an added book. Before there is one it is today, and
 * after a deleted history the day from which something is known again.
 */
export function firstDayOf({ sessions, facts, today }: ReadingRecords): string {
  return [...sessions, ...facts].reduce((first, { day }) => (day < first ? day : first), today);
}

/**
 * Returns how many of these days could have had a book: from the first day of use to today, both included. It is the 13 in "10 of
 * 13 days".
 */
export function daysThatCount(records: ReadingRecords, { from, to }: Days): number {
  const first = firstDayOf(records);
  return countDays({
    from: from < first ? first : from,
    to: to < records.today ? to : records.today,
  });
}
