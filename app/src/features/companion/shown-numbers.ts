// Which numbers a reader sees, in which order, and when one is left out. A number that is 0, or that says the same as the one
// before it, is no news: so nobody meets a wall of zeros, and a row of days that has ended is not mentioned at all.
//
// The other numbers of `core.metrics` that already have a source are not shown: they belong to Pro (docs/ARCHITECTURE.md §5).
import { measure, measureByDay, type ReadingRecords, weekOf } from "@app/core/metrics";

/** How a number is written: a length of time, a count, a count that is only estimated, or an hour of the day. */
export type NumberForm = "seconds" | "count" | "estimate" | "hour";

/** One line of the list. */
export interface ShownNumber {
  /** The key of its label in the word files. */
  readonly label: NumberLabel;
  readonly form: NumberForm;
  readonly amount: number;
}

/** The labels, as the word files have them. */
export type NumberLabel =
  | "numbers.today"
  | "numbers.week"
  | "numbers.row"
  | "numbers.days"
  | "numbers.total"
  | "numbers.pages"
  | "numbers.finished"
  | "numbers.bestDay"
  | "numbers.longestRow"
  | "numbers.started"
  | "numbers.hour";

/** What a reader sees at once, and what stands behind "More numbers". */
export interface ShownNumbers {
  readonly first: readonly ShownNumber[];
  readonly more: readonly ShownNumber[];
}

/** One day is no row. */
const SHORTEST_ROW = 2;

/** Less than a minute of reading is not worth a list. */
const LEAST_SECONDS = 60;

/** Chooses the numbers. Both lists are empty for a reader who has not read for a minute yet. */
export function chooseNumbers(records: ReadingRecords): ShownNumbers {
  const ask = (...[id, selection]: AskedFor): number => measure(id, records, selection) ?? 0;
  const total = ask("time.total");
  if (total < LEAST_SECONDS) return { first: [], more: [] };

  const today = ask("time.total", { days: { from: records.today, to: records.today } });
  const week = ask("time.total", { days: weekOf(records.today) });
  const days = ask("days.active");
  const row = ask("days.currentRow");
  const longestRow = ask("days.longestRow");
  const hour = measure("hour.favourite", records);
  return {
    first: [
      ...lineWhen(today >= LEAST_SECONDS, "numbers.today", "seconds", today),
      ...lineWhen(week >= LEAST_SECONDS && week > today, "numbers.week", "seconds", week),
      ...lineWhen(row >= SHORTEST_ROW, "numbers.row", "count", row),
      ...lineWhen(days > 0, "numbers.days", "count", days),
      ...lineWhen(total > week, "numbers.total", "seconds", total),
      ...countLine("numbers.pages", "estimate", ask("pages.estimated")),
      ...countLine("numbers.finished", "count", ask("books.finished")),
      ...lineWhen(days > 1, "numbers.bestDay", "seconds", longestDayOf(records)),
    ],
    more: [
      ...lineWhen(
        longestRow >= SHORTEST_ROW && longestRow > row,
        "numbers.longestRow",
        "count",
        longestRow,
      ),
      ...countLine("numbers.started", "count", ask("books.started")),
      ...lineWhen(hour !== undefined, "numbers.hour", "hour", hour ?? 0),
    ],
  };
}

type AskedFor = [id: Parameters<typeof measure>[0], selection?: Parameters<typeof measure>[2]];

/** Returns the seconds of the day with the most reading. */
function longestDayOf(records: ReadingRecords): number {
  return [...measureByDay("time.total", records).values()].reduce<number>(
    (longest, seconds = 0) => Math.max(longest, seconds),
    0,
  );
}

const countLine = (label: NumberLabel, form: NumberForm, amount: number) =>
  lineWhen(amount > 0, label, form, amount);

function lineWhen(
  isShown: boolean,
  label: NumberLabel,
  form: NumberForm,
  amount: number,
): readonly ShownNumber[] {
  return isShown ? [{ label, form, amount }] : [];
}
