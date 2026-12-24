// What "Total" lists: the free numbers over all time. One that is 0 is no news and is left out.
import {
  daysThatCount,
  firstDayOf,
  measure,
  type MetricId,
  type ReadingRecords,
} from "@app/core/metrics";

/** How a number is written. */
export type TotalForm = "seconds" | "count" | "estimate" | "hour" | "daysOf";

/** The labels, as the word files have them. */
export type TotalLabel =
  | "total.time"
  | "total.read"
  | "total.heard"
  | "total.days"
  | "total.finished"
  | "total.started"
  | "total.pages"
  | "total.longestRow"
  | "total.hour";

/** One line of the list. */
export interface TotalLine {
  readonly label: TotalLabel;
  readonly form: TotalForm;
  readonly amount: number;
}

/** One day is no row. */
const SHORTEST_ROW = 2;
/** Less than a minute of reading is not worth a line. */
const LEAST_SECONDS = 60;

const lineFrom = (
  least: number,
  label: TotalLabel,
  form: TotalForm,
  amount: number,
): readonly TotalLine[] => (amount >= least ? [{ label, form, amount }] : []);

/** Chooses the lines. None for a reader who has not read for a minute yet. */
export function listTotals(records: ReadingRecords): readonly TotalLine[] {
  const ask = (id: MetricId): number => measure(id, records) ?? 0;
  if (ask("time.total") < LEAST_SECONDS) return [];
  const heard = ask("time.listened");
  // Told apart only for who listens: the same number twice would be no news.
  const read = heard >= LEAST_SECONDS ? ask("time.read") : 0;
  return [
    ...lineFrom(LEAST_SECONDS, "total.time", "seconds", ask("time.total")),
    ...lineFrom(LEAST_SECONDS, "total.read", "seconds", read),
    ...lineFrom(LEAST_SECONDS, "total.heard", "seconds", heard),
    ...lineFrom(1, "total.days", "daysOf", ask("days.active")),
    ...lineFrom(1, "total.finished", "count", ask("books.finished")),
    ...lineFrom(1, "total.started", "count", ask("books.started")),
    ...lineFrom(1, "total.pages", "estimate", ask("pages.estimated")),
    ...lineFrom(SHORTEST_ROW, "total.longestRow", "count", ask("days.longestRow")),
    // There is an answer, because something was read: midnight is 0.
    ...lineFrom(0, "total.hour", "hour", ask("hour.favourite")),
  ];
}

/** Returns how many days there were since the first day of use, today included. */
export function countAllDays(records: ReadingRecords): number {
  return daysThatCount(records, { from: firstDayOf(records), to: records.today });
}
