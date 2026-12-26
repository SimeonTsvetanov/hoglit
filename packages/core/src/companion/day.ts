// The reading of a day: how much of the reader's own goal is done, and how the hedgehog feels about it. Nothing of this touches
// the level, which never falls, and nothing is taken away: a day begins empty, and a day without a book ends as one.

/** The goal of whoever has not chosen one: half an hour. The step of a day (units.ts) is shorter, and the same for all. */
export const USUAL_GOAL = 30;

/** The goals to choose from, in minutes. */
export const GOALS = { least: 5, most: 180, step: 5 } as const;

/**
 * How the hedgehog feels. The words are for the code.
 *
 * - `proud`: the goal of today is reached.
 * - `lively`: somebody has read today or lately, or nothing was read ever yet.
 * - `hungry`: two whole days without a book, or more. It would like a story.
 * - `asleep`: five days without a book. It waits.
 * - `curled`: a week without one. It has rolled itself up, and is never ill: with the next book it is lively again.
 */
export type Mood = "proud" | "lively" | "hungry" | "asleep" | "curled";

/** So many days after the last one with a book it is hungry: a Saturday and a Sunday off are no reason yet. */
const HUNGRY_AFTER_DAYS = 3;
/** And so many days after it, it sleeps, and later it rolls itself up. */
const ASLEEP_AFTER_DAYS = 5;
const CURLED_AFTER_DAYS = 7;

/** What a mood depends on. */
export interface Lately {
  /** The whole active minutes of today. */
  readonly minutesToday: number;
  /** The goal of a day in minutes. */
  readonly goal: number;
  /** 0 when something was read today, 1 when it was yesterday. `undefined` when nothing was read ever. */
  readonly daysSinceBook: number | undefined;
}

/**
 * Returns how the hedgehog feels now.
 *
 * @example
 * moodOf({ minutesToday: 12, goal: 30, daysSinceBook: 0 }); // "lively"
 */
export function moodOf({ minutesToday, goal, daysSinceBook = 0 }: Lately): Mood {
  if (minutesToday >= goal) return "proud";
  if (daysSinceBook >= CURLED_AFTER_DAYS) return "curled";
  if (daysSinceBook >= ASLEEP_AFTER_DAYS) return "asleep";
  return daysSinceBook >= HUNGRY_AFTER_DAYS ? "hungry" : "lively";
}
