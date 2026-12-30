// The next days as they are when nobody reads: the widget shows them while the app is closed, and nobody works them out then.
import type { ReadingRecords } from "@app/core/metrics";
import { type Today, todayOf } from "../today.ts";

/** One of the days, with how the hedgehog is on it. */
export interface DayAhead extends Today {
  /** YYYY-MM-DD */
  readonly from: string;
}

/** By then the hedgehog is rolled up, and stays so until somebody reads (`moodOf` of `core.companion`). */
const LAST_CHANGE = 8;

/** Lists today, and each later day on which something changes. Every one holds until the next. */
export function listDaysAhead(records: ReadingRecords, goal: number): readonly DayAhead[] {
  const days = Array.from({ length: LAST_CHANGE + 1 }, (_, count) => {
    const from = addDays(records.today, count);
    return { from, ...todayOf({ ...records, today: from }, goal) };
  });
  return days.filter((day, index) => !isSameAs(day, days[index - 1]));
}

const isSameAs = (day: DayAhead, before: DayAhead | undefined): boolean =>
  day.minutes === before?.minutes && day.mood === before.mood;

/** Returns the day that comes so many days after this one. */
function addDays(day: string, count: number): string {
  const moved = new Date(`${day}T00:00:00Z`);
  moved.setUTCDate(moved.getUTCDate() + count);
  return moved.toISOString().slice(0, 10);
}
