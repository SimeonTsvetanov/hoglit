// Which level the growth units give, and the stars that come after the last level.
import { type ActiveTime, type Growth, growthOf, UNITS_PER_STEP, unitsOf } from "./units.ts";

/**
 * The units with which levels 1, 2 and 3 begin: all within the first step, after 2 and after 10 minutes. So whoever tries the
 * app for the first time sees at once that something grows.
 */
const UNITS_FOR_FIRST_LEVELS = [0, 3, 15];

/**
 * The steps with which each level from the fourth on begins, ten levels in a row. On this day at the earliest it is reached.
 *
 * It is the curve `floor(4 * (n - 1) ** 2.07 / 30)`, and `levels.test.ts` compares every number with it. The numbers stand here
 * so that anybody can read what a level needs, and so that no level depends on how exactly a device calculates `**`, which the
 * language leaves open. No level may ever need more than now: a reader's level would fall.
 */
// The rows of ten are what makes the table easy to read, so the formatter keeps out.
// prettier-ignore
const STEPS_FOR_LEVEL = [
  1, 2, 3, 5, 7, 9, 12, // 4 to 10
  15, 19, 22, 26, 31, 36, 41, 47, 52, 59, // 11 to 20
  65, 72, 80, 87, 95, 104, 113, 122, 132, 141, // 21 to 30
  152, 162, 174, 185, 197, 209, 222, 235, 248, 262, // 31 to 40
  276, 290, 305, 320, 336, 352, 368, 385, 402, 420, // 41 to 50
  438, 456, 475, 494, 514, 533, 554, 574, 596, 617, // 51 to 60
  639, 661, 684, 707, 730, 754, 778, 803, 828, 853, // 61 to 70
  879, 905, 932, 959, 986, 1_014, 1_042, 1_071, 1_100, 1_129, // 71 to 80
  1_159, 1_189, 1_220, 1_251, 1_282, 1_314, 1_346, 1_379, 1_412, 1_446, // 81 to 90
  1_479, 1_514, 1_548, 1_583, 1_619, 1_655, 1_691, 1_728, 1_765, 1_802, // 91 to 100
];

/** The units with which each level begins. Level n stands at index n - 1. */
const UNITS_FOR_LEVEL: readonly number[] = [
  ...UNITS_FOR_FIRST_LEVELS,
  ...STEPS_FOR_LEVEL.map((steps) => steps * UNITS_PER_STEP),
];

/** The last level there is. After it come stars. */
export const LAST_LEVEL = UNITS_FOR_LEVEL.length;

/** The units with which level 100 begins, the last one. */
const LAST_LEVEL_UNITS = UNITS_FOR_LEVEL.at(-1) ?? 0;

/** A star costs about as much as the last level did: growth goes on at the pace it had. */
const STEPS_PER_STAR = 37;
const UNITS_PER_STAR = STEPS_PER_STAR * UNITS_PER_STEP;

/** Returns the level that this growth is worth, 1 to 100: as many levels as have begun. It never falls, as growth never does. */
export function levelOf(growth: Growth): number {
  const units = unitsOf(growth);
  return UNITS_FOR_LEVEL.filter((needed) => needed <= units).length;
}

/**
 * Returns a growth that is worth at least this level, and the growth itself when it is worth it already. So no reader falls below the
 * highest level that was ever reached, whatever happens to the sessions: a cabin that has opened stays open.
 */
export function raisedToLevel(growth: Growth, level: number): Growth {
  const units = UNITS_FOR_LEVEL[Math.min(level, LAST_LEVEL) - 1] ?? 0;
  return units <= unitsOf(growth) ? growth : { ...growth, tenths: units * 10 };
}

/** Returns how many stars there are beside level 100, without an end. Below that level it is 0. */
export function starsOf(growth: Growth): number {
  return Math.max(0, Math.floor((unitsOf(growth) - LAST_LEVEL_UNITS) / UNITS_PER_STAR));
}

/** What lies between this growth and the next level, or after level 100 the next star. */
export interface WayToNext {
  /** Growth units that are still missing, with at most one digit behind the point. Always more than 0. */
  readonly unitsLeft: number;
  /** How much of the way is done, from 0 to 1. */
  readonly share: number;
  /** How many steps the whole way has: 1 for each of the first levels, which are parts of one. */
  readonly steps: number;
}

/** Measures the way from this growth to the next level, or to the next star. */
export function wayToNext(growth: Growth): WayToNext {
  const units = unitsOf(growth);
  const begun = UNITS_FOR_LEVEL.findLast((needed) => needed <= units) ?? 0;
  const next = UNITS_FOR_LEVEL.find((needed) => needed > units);
  const [from, to] =
    next === undefined
      ? [
          LAST_LEVEL_UNITS + starsOf(growth) * UNITS_PER_STAR,
          LAST_LEVEL_UNITS + (starsOf(growth) + 1) * UNITS_PER_STAR,
        ]
      : [begun, next];
  // Tenths again: 4 - 0.3 is not 3.7 for a computer.
  return {
    unitsLeft: Math.round((to - units) * 10) / 10,
    share: (units - from) / (to - from),
    steps: Math.ceil((to - from) / UNITS_PER_STEP),
  };
}

/** Returns the growth units that are missing for a level, or 0 when it has been reached. */
export function unitsToLevel(level: number, growth: Growth): number {
  const needed = UNITS_FOR_LEVEL[level - 1] ?? LAST_LEVEL_UNITS;
  return Math.max(0, Math.round((needed - unitsOf(growth)) * 10) / 10);
}

/**
 * Returns the day on which each level was reached, YYYY-MM-DD, by the level. One that the growth of a deleted history had
 * reached already has no day: nobody knows it any more.
 */
export function daysOfLevels(
  sessions: readonly ActiveTime[],
  earlier: Growth,
): ReadonlyMap<number, string> {
  const sessionsOf = Map.groupBy(sessions, ({ day }) => day);
  const reached = new Map<number, string>();
  let growth = earlier;
  let level = levelOf(earlier);
  for (const day of [...sessionsOf.keys()].toSorted()) {
    growth = growthOf(sessionsOf.get(day) ?? [], growth);
    for (const now = levelOf(growth); level < now;) {
      level += 1;
      reached.set(level, day);
    }
  }
  return reached;
}
