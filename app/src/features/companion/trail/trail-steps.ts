// The growth trail as a list: all 100 levels, when each was reached, and how far the others are.
import {
  type Age,
  ageOf,
  AGES,
  daysOfLevels,
  type GiftCode,
  giftOfLevel,
  growthOf,
  LAST_LEVEL,
  levelOf,
  unitsToLevel,
} from "@app/core/companion";
import type { ReadingRecords } from "@app/core/metrics";
import { minutesOfToday, type Missing, missingFor } from "../next-step.ts";

/** One level on the trail. */
export interface TrailStep {
  readonly level: number;
  /** The age that begins here. */
  readonly begins: Age | undefined;
  /** What it gives. Missing for the first level and for one far away: that is a surprise. */
  readonly gift: GiftCode | undefined;
  readonly way:
    | {
        readonly is: "behind";
        /** When it was reached, YYYY-MM-DD. Missing when that history was deleted, and for the first level. */
        readonly day: string | undefined;
      }
    | { readonly is: "here" }
    | {
        readonly is: "ahead";
        /** Missing for a level far away. */
        readonly missing: Missing | undefined;
      };
}

/** So many levels ahead say how far they are. Beyond them only the ages and the last one do: the rest is a way to look along. */
const LEVELS_IN_SIGHT = 5;

/** Lists the levels from the last to the first: the trail leads upwards. */
export function listSteps(records: ReadingRecords): readonly TrailStep[] {
  const { sessions, earlierGrowth } = records;
  const growth = growthOf(sessions, earlierGrowth);
  const now = levelOf(growth);
  const days = daysOfLevels(sessions, earlierGrowth);
  const minutesToday = minutesOfToday(records);
  const isBeginning = (level: number): boolean => AGES.some(({ fromLevel }) => fromLevel === level);
  const wayTo = (level: number): TrailStep["way"] => {
    if (level < now) return { is: "behind", day: days.get(level) };
    if (level === now) return { is: "here" };
    const isTold = level <= now + LEVELS_IN_SIGHT || level === LAST_LEVEL || isBeginning(level);
    if (!isTold) return { is: "ahead", missing: undefined };
    return { is: "ahead", missing: missingFor(unitsToLevel(level, growth), minutesToday) };
  };
  return Array.from({ length: LAST_LEVEL }, (_, index) => {
    const level = LAST_LEVEL - index;
    return {
      level,
      begins: isBeginning(level) ? ageOf(level) : undefined,
      gift: level <= now + LEVELS_IN_SIGHT ? giftOfLevel(level) : undefined,
      way: wayTo(level),
    };
  });
}
