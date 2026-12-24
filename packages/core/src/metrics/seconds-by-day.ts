// The time with a book for each day, without the table of all numbers: the shelf shows it at the first visit.
import { timeTotal } from "./numbers/time.ts";
import type { ReadingRecords } from "./records.ts";

/** Returns the same as `measureByDay("time.total", records)`: the seconds of each day on which something was read. */
export function secondsByDay(records: ReadingRecords): ReadonlyMap<string, number> {
  const sessionsOf = Map.groupBy(records.sessions, ({ day }) => day);
  return new Map(
    [...sessionsOf].map(([day, sessions]) => [
      day,
      timeTotal.calculate({ ...records, sessions }) ?? 0,
    ]),
  );
}
