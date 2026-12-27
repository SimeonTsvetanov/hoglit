// What reading earns: a step for each day with twenty minutes, and nothing for more, so that every reader grows by coming back
// tomorrow and nobody by one long night. Shorter days are added up. Hours have their own rewards (core.rewards).
//
// Everything here is counted in whole tenths of a unit, and a step is 300 of them. Up to 2026-12-25 a day could earn more; what
// it earned then stays (`tenthsOfOldDay`), so no level fell when the rule changed.
import type { Session } from "../contracts/index.ts";

/** What reading has earned so far. Neither a book nor a date is in it, so it may stay when the history is deleted. */
export interface Growth {
  /** Growth units in whole tenths. {@link unitsOf} makes units of them. */
  readonly tenths: number;
  /** Days with a book: those with at least one active minute. */
  readonly days: number;
}

/** Nothing earned yet. It is the earlier growth of every reader who has never deleted a history. */
export const NO_GROWTH: Growth = { tenths: 0, days: 0 };

/** A step on every day of a hundred years. No reader has more, and a damaged or made-up sum may not keep the app counting. */
const MOST_EARLIER_TENTHS = 100 * 366 * 300;

/** The part of a session that growth needs. */
export type ActiveTime = Pick<Session, "day" | "activeSeconds">;

/** The active minutes that make a day a step. */
export const STEP_MINUTES = 20;
/** The growth units of a step. */
export const UNITS_PER_STEP = 30;

const SECONDS_PER_MINUTE = 60;
const TENTHS_PER_UNIT = 10;
const TENTHS_PER_STEP = UNITS_PER_STEP * TENTHS_PER_UNIT;
const TENTHS_PER_MINUTE = TENTHS_PER_STEP / STEP_MINUTES;

/** The last day on which a day could earn more than a step, YYYY-MM-DD. */
const LAST_OLD_DAY = "2026-12-25";

/** What a minute of such a day earned, from the first one on: a whole unit, a half, a fifth, and nothing after the last row. */
const OLD_TENTHS_BY_MINUTE = [
  { upToMinute: 30, tenths: 10 },
  { upToMinute: 90, tenths: 5 },
  { upToMinute: 180, tenths: 2 },
];

/** Cuts the minutes of an old day into the rows of the table, and adds up what each part earned. */
function tenthsOfOldDay(minutes: number): number {
  let tenths = 0;
  let countedTo = 0;
  for (const row of OLD_TENTHS_BY_MINUTE) {
    const minutesInRow = Math.max(0, Math.min(minutes, row.upToMinute) - countedTo);
    tenths += minutesInRow * row.tenths;
    countedTo = row.upToMinute;
  }
  return tenths;
}

function tenthsOfDay(day: string, minutes: number): number {
  const tenths = Math.min(minutes, STEP_MINUTES) * TENTHS_PER_MINUTE;
  return day > LAST_OLD_DAY ? tenths : Math.max(tenths, tenthsOfOldDay(minutes));
}

/** Adds up the seconds of each day and returns it with its whole minutes; the seconds left over earn nothing. */
function minutesOfDays(sessions: readonly ActiveTime[]): readonly (readonly [string, number])[] {
  const seconds = new Map<string, number>();
  for (const { day, activeSeconds } of sessions) {
    seconds.set(day, (seconds.get(day) ?? 0) + activeSeconds);
  }
  return [...seconds].map(([day, sum]) => [day, Math.floor(sum / SECONDS_PER_MINUTE)]);
}

/**
 * Returns what all reading has earned: that of the sessions, on top of what was earned earlier.
 *
 * @remarks
 * The result has the form of `earlier`. So "Delete my reading history" keeps the growth by storing this result before the
 * sessions go: from then on it is the `earlier` of a history that begins empty.
 *
 * @param sessions - All that are stored, each once, in any order. Sessions of one day must come in one call: given in two, that
 * day would earn its step twice. Only a deletion may part a day, which then begins again: to keep it whole, the
 * day would have to be stored (adr/001).
 * @param earlier - The growth of sessions that were deleted, or {@link NO_GROWTH}. It has no default, because whoever forgot it
 * would let the level fall.
 *
 * @example
 * growthOf([{ day: "2026-12-23", activeSeconds: 1_200 }], NO_GROWTH); // { tenths: 300, days: 1 }
 */
export function growthOf(sessions: readonly ActiveTime[], earlier: Growth): Growth {
  const minutesByDay = minutesOfDays(sessions);
  return {
    tenths: minutesByDay.reduce(
      (sum, [day, minutes]) => sum + tenthsOfDay(day, minutes),
      Math.min(earlier.tenths, MOST_EARLIER_TENTHS),
    ),
    days: earlier.days + minutesByDay.filter(([, minutes]) => minutes > 0).length,
  };
}

/** Returns the growth units, with at most one digit behind the point. */
export function unitsOf({ tenths }: Growth): number {
  return tenths / TENTHS_PER_UNIT;
}

/** Returns the steps of these sessions alone, at most one for each day: also on a day of the old rule. */
export function stepsIn(sessions: readonly ActiveTime[]): number {
  const minutes = minutesOfDays(sessions).map(([, many]) => Math.min(many, STEP_MINUTES));
  return Math.floor(minutes.reduce((sum, many) => sum + many, 0) / STEP_MINUTES);
}

/** Returns the whole steps that were made. */
export function stepsOf({ tenths }: Growth): number {
  return Math.floor(tenths / TENTHS_PER_STEP);
}

/**
 * Returns how many more minutes of today earn so many units, or `undefined` when today cannot earn them any more.
 *
 * @param minutesToday - The whole active minutes that today has already.
 *
 * @example
 * minutesToEarn(15, 0); // 10
 * minutesToEarn(15, 12); // undefined: 8 minutes of today still count
 */
export function minutesToEarn(units: number, minutesToday: number): number | undefined {
  const minutes = Math.ceil((units * TENTHS_PER_UNIT) / TENTHS_PER_MINUTE);
  return minutesToday + minutes <= STEP_MINUTES ? minutes : undefined;
}

/** Returns how many days earn so many units, with a step on each. */
export function daysToEarn(units: number): number {
  return Math.ceil(units / UNITS_PER_STEP);
}
