// How far it is to the next level, in the words that fit: minutes when today is enough, days when it is not.
import {
  type Growth,
  growthOf,
  halfHoursToEarn,
  levelOf,
  minutesToEarn,
  starsOf,
  wayToNext,
} from "@app/core/companion";
import { measure, type ReadingRecords } from "@app/core/metrics";

/** With more than two hours missing, minutes say nothing any more (docs/SPEC.md, S-052). */
const MOST_MINUTES = 120;
const LAST_LEVEL = 100;

/** Where the hedgehog stands, and what comes next. */
export interface GrowthNow {
  readonly level: number;
  /** Beside level 100. 0 below it. */
  readonly stars: number;
  /** How much of the way to the next level is done, from 0 to 1. */
  readonly share: number;
  readonly next: {
    /** `undefined` after the last level: a star comes next. */
    readonly level: number | undefined;
    readonly missing: Missing;
  };
}

/** What is missing: minutes that today can still have, or days with half an hour each. */
export type Missing = { readonly minutes: number } | { readonly days: number };

/**
 * Says how so many growth units can be earned.
 *
 * @param minutesToday - The whole active minutes that today has already.
 */
export function missingFor(units: number, minutesToday: number): Missing {
  const minutes = minutesToEarn(units, minutesToday);
  return minutes !== undefined && minutes <= MOST_MINUTES
    ? { minutes }
    : { days: halfHoursToEarn(units) };
}

/** Returns the whole minutes of today so far. */
export function minutesOfToday(records: ReadingRecords): number {
  const { today } = records;
  const seconds = measure("time.total", records, { days: { from: today, to: today } }) ?? 0;
  return Math.floor(seconds / 60);
}

/** Works out the growth from all that was read. */
export function growthNow(records: ReadingRecords): GrowthNow {
  const { sessions, earlierGrowth } = records;
  const growth: Growth = growthOf(sessions, earlierGrowth);
  const level = levelOf(growth);
  const { unitsLeft, share } = wayToNext(growth);
  return {
    level,
    stars: starsOf(growth),
    share,
    next: {
      level: level < LAST_LEVEL ? level + 1 : undefined,
      missing: missingFor(unitsLeft, minutesOfToday(records)),
    },
  };
}
