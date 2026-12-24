// How well the hedgehog is today, from all that was read.
import { FULL_HEALTH, healthOf, LOWEST_HEALTH, minutesToFullHealth } from "@app/core/companion";
import { measureByDay, numberOfDay, type ReadingRecords } from "@app/core/metrics";

/** How it feels, in the four ways for which there are words. */
export type Feeling = "asleep" | "hungry" | "fine" | "lively";

/** The health, and what the reader can do for it. */
export interface HealthNow {
  /** From 0 to 100, though it never gets to 0. */
  readonly health: number;
  readonly feeling: Feeling;
  /** The minutes with a book that make it quite well. */
  readonly minutesMissing: number;
}

/** Works out the health. A history that was deleted leaves it as well as a new one: nothing is held against a reader. */
export function healthNow(records: ReadingRecords): HealthNow {
  const today = numberOfDay(records.today);
  // A clock that was set back can leave days that are still to come: they count for nothing.
  const read = [...measureByDay("time.total", records)]
    .map(([day, seconds = 0]) => ({ day: numberOfDay(day), minutes: Math.floor(seconds / 60) }))
    .filter(({ day, minutes }) => day <= today && minutes > 0);
  const first = read.reduce((earliest, { day }) => Math.min(earliest, day), today);
  const minutesByDay = new Array<number>(today - first + 1).fill(0);
  for (const { day, minutes } of read) minutesByDay[day - first] = minutes;
  const health = healthOf(minutesByDay);
  return { health, feeling: feelingAt(health), minutesMissing: minutesToFullHealth(health) };
}

function feelingAt(health: number): Feeling {
  if (health <= LOWEST_HEALTH) return "asleep";
  if (health < FULL_HEALTH / 2) return "hungry";
  return health < 0.8 * FULL_HEALTH ? "fine" : "lively";
}
