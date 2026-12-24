// The list of all numbers, and the way to ask for one by its name.
import type { Days } from "./calendar.ts";
import { type Metric } from "./metric.ts";
import { booksAbandoned, booksFinished, booksStarted } from "./numbers/books.ts";
import { daysActive, daysCurrentRow, daysLongestRow } from "./numbers/days.ts";
import { hourFavourite, weekdayFavourite } from "./numbers/favourites.ts";
import { growthLevel, growthUnits } from "./numbers/growth.ts";
import { notesMade } from "./numbers/notes.ts";
import { bookDaysToFinish, bookTimeLeft, bookTimeSpent } from "./numbers/one-book.ts";
import { sessionsAverage, sessionsCount, sessionsLongest } from "./numbers/sittings.ts";
import { timeListened, timeRead, timeTotal } from "./numbers/time.ts";
import { pagesEstimated, speedPlayback, speedWords, wordsRead } from "./numbers/words.ts";
import { type ReadingRecords, type Selection, selectRecords } from "./records.ts";

/** Every number of the app, in the order of docs/ARCHITECTURE.md §5. A new one is one more line. */
export const METRICS = [
  timeRead,
  timeListened,
  timeTotal,
  daysActive,
  daysLongestRow,
  daysCurrentRow,
  booksStarted,
  booksFinished,
  booksAbandoned,
  wordsRead,
  pagesEstimated,
  speedWords,
  speedPlayback,
  sessionsCount,
  sessionsLongest,
  sessionsAverage,
  hourFavourite,
  weekdayFavourite,
  notesMade,
  bookDaysToFinish,
  bookTimeSpent,
  bookTimeLeft,
  growthUnits,
  growthLevel,
] as const;

/** Names one number, such as `time.read`. */
export type MetricId = (typeof METRICS)[number]["id"];

const BY_ID: ReadonlyMap<string, Metric> = new Map(METRICS.map((metric) => [metric.id, metric]));

/**
 * Returns one number about everything that was read, or about some days or one book.
 *
 * @returns 0 when there is nothing yet. `undefined` when there is no answer: a favourite hour before the first session, how
 * long an unfinished book took, a number about one book without a book.
 *
 * @example
 * measure("time.total", records); // 5400: the seconds of all time
 * measure("time.total", records, { days: weekOf(records.today) }); // of this week
 * measure("book.timeLeft", records, { bookId });
 */
export function measure(
  id: MetricId,
  records: ReadingRecords,
  selection: Selection = {},
): number | undefined {
  const metric = BY_ID.get(id);
  if (metric === undefined) return undefined;
  if (metric.isAboutOneBook && selection.bookId === undefined) return undefined;
  return metric.calculate(selectRecords(records, selection));
}

/** Returns a number for each day on which something was read, by the day: of all time, or of some days. */
export function measureByDay(
  id: MetricId,
  records: ReadingRecords,
  days?: Days,
): ReadonlyMap<string, number | undefined> {
  const chosen = selectRecords(records, { days });
  return measureByGroup(id, chosen, { lists: [chosen.sessions], nameOf: ({ day }) => day });
}

/** Returns a number for each month in which something was read or finished, by the month, YYYY-MM. */
export function measureByMonth(
  id: MetricId,
  records: ReadingRecords,
  days?: Days,
): ReadonlyMap<string, number | undefined> {
  const chosen = selectRecords(records, { days });
  const { sessions, facts } = chosen;
  return measureByGroup(id, chosen, {
    lists: [sessions, facts],
    nameOf: ({ day }) => day.slice(0, "YYYY-MM".length),
  });
}

interface Dated {
  readonly day: string;
}

interface Groups {
  /** Which records make a group. */
  readonly lists: readonly (readonly Dated[])[];
  readonly nameOf: (record: Dated) => string;
}

function measureByGroup(
  id: MetricId,
  records: ReadingRecords,
  { lists, nameOf }: Groups,
): ReadonlyMap<string, number | undefined> {
  const names = new Set(lists.flatMap((list) => list.map(nameOf)));
  const sessionsOf = Map.groupBy(records.sessions, nameOf);
  const factsOf = Map.groupBy(records.facts, nameOf);
  return new Map(
    [...names].map((name) => [
      name,
      // Grouped once, or ten years of days would each look through ten years of sessions.
      measure(id, {
        ...records,
        sessions: sessionsOf.get(name) ?? [],
        facts: factsOf.get(name) ?? [],
      }),
    ]),
  );
}
