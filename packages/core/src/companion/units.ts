// What reading earns: growth units, and days with a book. Each day counts for itself, because the first minutes of a day
// earn the most: coming back tomorrow is worth more than one long night.
//
// Everything here is counted in whole tenths of a unit. A sum of fractions such as 0.2 is not always exact (0.2 + 0.2 + 0.2
// gives 0.6000000000000001) and could end a hair below the limit of a level; whole numbers add up exactly, in any order.
import type { Session } from "../contracts/index.ts";

/** What reading has earned so far. Neither a book nor a date is in it, so it may stay when the history is deleted. */
export interface Growth {
  /** Growth units in whole tenths. {@link unitsOf} makes units of them. */
  readonly tenths: number;
  /** Days with a book: those with at least one active minute. The finds of wave 4 are counted in them. */
  readonly days: number;
}

/** Nothing earned yet. It is the earlier growth of every reader who has never deleted a history. */
export const NO_GROWTH: Growth = { tenths: 0, days: 0 };

/** The part of a session that growth needs. */
export type ActiveTime = Pick<Session, "day" | "activeSeconds">;

const SECONDS_PER_MINUTE = 60;
const TENTHS_PER_UNIT = 10;

/** What a minute of a day earns, from the first one on: a whole unit, a half, a fifth. After the last row it earns nothing. */
const TENTHS_BY_MINUTE = [
  { upToMinute: 30, tenths: 10 },
  { upToMinute: 90, tenths: 5 },
  { upToMinute: 180, tenths: 2 },
];

/** Cuts the minutes of one day into the rows of the table, and adds up what each part earns. */
function tenthsOfDay(minutes: number): number {
  let tenths = 0;
  let countedTo = 0;
  for (const row of TENTHS_BY_MINUTE) {
    const minutesInRow = Math.max(0, Math.min(minutes, row.upToMinute) - countedTo);
    tenths += minutesInRow * row.tenths;
    countedTo = row.upToMinute;
  }
  return tenths;
}

/** Adds up the seconds of each day and returns its whole minutes; the seconds left over earn nothing. */
function minutesOfDays(sessions: readonly ActiveTime[]): readonly number[] {
  const seconds = new Map<string, number>();
  for (const { day, activeSeconds } of sessions) {
    seconds.set(day, (seconds.get(day) ?? 0) + activeSeconds);
  }
  return [...seconds.values()].map((sum) => Math.floor(sum / SECONDS_PER_MINUTE));
}

/**
 * Returns what all reading has earned: that of the sessions, on top of what was earned earlier.
 *
 * @remarks
 * The result has the form of `earlier`. So "Delete my reading history" keeps the growth by storing this result before the
 * sessions go: from then on it is the `earlier` of a history that begins empty.
 *
 * @param sessions - All that are stored, each once, in any order. Sessions of one day must come in one call: given in two, that
 * day would earn its first 30 minutes twice. Only a deletion may part a day, which then begins again: to keep it whole, the
 * day would have to be stored (adr/001).
 * @param earlier - The growth of sessions that were deleted, or {@link NO_GROWTH}. It has no default, because whoever forgot it
 * would let the level fall.
 *
 * @example
 * growthOf([{ day: "2026-12-23", activeSeconds: 5_400 }], NO_GROWTH); // { tenths: 600, days: 1 }
 */
export function growthOf(sessions: readonly ActiveTime[], earlier: Growth): Growth {
  const minutesByDay = minutesOfDays(sessions);
  return {
    tenths: minutesByDay.reduce((sum, minutes) => sum + tenthsOfDay(minutes), earlier.tenths),
    days: earlier.days + minutesByDay.filter((minutes) => minutes > 0).length,
  };
}

/** Returns the growth units, with at most one digit behind the point. */
export function unitsOf({ tenths }: Growth): number {
  return tenths / TENTHS_PER_UNIT;
}

/**
 * Returns how many more minutes of today earn so many units, or `undefined` when today cannot earn them any more.
 *
 * @param minutesToday - The whole active minutes that today has already: after the first 30 a minute earns less.
 *
 * @example
 * minutesToEarn(10, 0); // 10
 * minutesToEarn(10, 25); // 15: five whole units, and ten halves
 * minutesToEarn(100, 0); // undefined
 */
export function minutesToEarn(units: number, minutesToday: number): number | undefined {
  const wanted = tenthsOfDay(minutesToday) + units * TENTHS_PER_UNIT;
  const mostMinutes = TENTHS_BY_MINUTE.at(-1)?.upToMinute ?? 0;
  for (let minutes = minutesToday; minutes <= mostMinutes; minutes += 1) {
    if (tenthsOfDay(minutes) >= wanted) return minutes - minutesToday;
  }
  return undefined;
}

/** Returns how many days earn so many units, with half an hour on each: the part of a day that counts in full. */
export function halfHoursToEarn(units: number): number {
  return Math.ceil(units / 30);
}
