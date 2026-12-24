// Which level the growth units give, and the stars that come after the last level.
import { type ActiveTime, type Growth, growthOf, unitsOf } from "./units.ts";

/**
 * The units with which each level begins, ten levels in a row. Level n stands at index n - 1.
 *
 * The curve is `round(4 * (n - 1) ** 2.07)`, and `levels.test.ts` compares every number with it. The numbers stand here so
 * that anybody can read what a level needs, and so that no level depends on how exactly a device calculates `**`, which the
 * language leaves open.
 */
// The rows of ten are what makes the table easy to read, so the formatter keeps out.
// prettier-ignore
const UNITS_FOR_LEVEL = [
  0, 4, 17, 39, 71, 112, 163, 225, 296, 378, // 1 to 10
  470, 572, 685, 809, 943, 1_088, 1_243, 1_410, 1_587, 1_775, // 11 to 20
  1_973, 2_183, 2_404, 2_635, 2_878, 3_132, 3_397, 3_673, 3_960, 4_258, // 21 to 30
  4_568, 4_889, 5_221, 5_564, 5_919, 6_285, 6_662, 7_051, 7_451, 7_863, // 31 to 40
  8_286, 8_720, 9_166, 9_624, 10_093, 10_573, 11_065, 11_569, 12_085, 12_611, // 41 to 50
  13_150, 13_700, 14_262, 14_836, 15_421, 16_018, 16_627, 17_247, 17_880, 18_524, // 51 to 60
  19_179, 19_847, 20_526, 21_218, 21_921, 22_636, 23_362, 24_101, 24_852, 25_614, // 61 to 70
  26_388, 27_175, 27_973, 28_783, 29_605, 30_439, 31_286, 32_144, 33_014, 33_896, // 71 to 80
  34_790, 35_696, 36_615, 37_545, 38_487, 39_442, 40_408, 41_387, 42_378, 43_381, // 81 to 90
  44_396, 45_423, 46_462, 47_514, 48_577, 49_653, 50_741, 51_841, 52_954, 54_079, // 91 to 100
] as const;

/** The last level there is. After it come stars. */
export const LAST_LEVEL = UNITS_FOR_LEVEL.length;

/** The units with which level 100 begins, the last one. */
const LAST_LEVEL_UNITS = UNITS_FOR_LEVEL[99];

/** A star costs as much as the last level did, about 38 days at 30 minutes a day: growth goes on at the pace it had. */
const UNITS_PER_STAR = LAST_LEVEL_UNITS - UNITS_FOR_LEVEL[98];

/**
 * Returns the level that this growth is worth now, 1 to 100: as many levels as have begun.
 *
 * @remarks
 * It is not the highest level ever reached, which never falls (R1). Wave 4 stores that one and shows it.
 */
export function levelOf(growth: Growth): number {
  const units = unitsOf(growth);
  return UNITS_FOR_LEVEL.filter((needed) => needed <= units).length;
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
  return { unitsLeft: Math.round((to - units) * 10) / 10, share: (units - from) / (to - from) };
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
