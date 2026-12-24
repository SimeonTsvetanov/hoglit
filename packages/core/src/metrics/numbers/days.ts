// Days with a book, and how many of them came one after the other.
import { numberOfDay } from "../calendar.ts";
import { defineMetric } from "../metric.ts";
import type { ReadingRecords } from "../records.ts";

/** A day counts from its first active minute on, however many sessions that minute took (docs/SPEC.md, DEF-13). */
const LEAST_SECONDS = 60;

/** Returns the numbers of the days with a book, from the first to the last. */
function daysWithBook({ sessions }: ReadingRecords): readonly number[] {
  const seconds = new Map<string, number>();
  for (const { day, activeSeconds } of sessions) {
    seconds.set(day, (seconds.get(day) ?? 0) + activeSeconds);
  }
  return [...seconds]
    .filter(([, sum]) => sum >= LEAST_SECONDS)
    .map(([day]) => numberOfDay(day))
    .toSorted((a, b) => a - b);
}

/** One stretch of days without a gap. */
interface Row {
  readonly last: number;
  readonly length: number;
}

function rowsOf(days: readonly number[]): readonly Row[] {
  const rows: Row[] = [];
  for (const day of days) {
    const row = rows.at(-1);
    if (row?.last === day - 1) rows[rows.length - 1] = { last: day, length: row.length + 1 };
    else rows.push({ last: day, length: 1 });
  }
  return rows;
}

/** Different days with a book. */
export const daysActive = defineMetric({
  id: "days.active",
  unit: "days",
  calculate: (records) => daysWithBook(records).length,
});

/** The most days with a book that ever came one after the other. */
export const daysLongestRow = defineMetric({
  id: "days.longestRow",
  unit: "days",
  calculate: (records) =>
    rowsOf(daysWithBook(records)).reduce((longest, { length }) => Math.max(longest, length), 0),
});

/** The days in a row up to now. Yesterday is enough: today is not over, so nothing has ended yet. */
export const daysCurrentRow = defineMetric({
  id: "days.currentRow",
  unit: "days",
  calculate: (records) => {
    const today = numberOfDay(records.today);
    const row = rowsOf(daysWithBook(records)).findLast(({ last }) => last <= today);
    // A clock that was set back can leave days that are still to come. They end no row and are no part of one.
    return row !== undefined && row.last >= today - 1 ? row.length : 0;
  },
});
