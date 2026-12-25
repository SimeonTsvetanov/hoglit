// How far a reader is with each reward.
import { type Achievements } from "./achievements.ts";
import { type Reward, type RewardCode, REWARDS } from "./list.ts";

/** One reward, and how much of it is done. */
export interface RewardProgress {
  readonly reward: Reward;
  /** How much of what it counts there is, at most the goal. */
  readonly done: number;
  /** From 0 to 1. */
  readonly share: number;
}

/** Returns every reward in the order of the list, with how far the reader is. */
export function progressOf(achievements: Achievements): readonly RewardProgress[] {
  return REWARDS.map((reward) => {
    const done = Math.min(achievements[reward.counts], reward.goal);
    return { reward, done, share: done / reward.goal };
  });
}

/** Lists the codes of the rewards that this reading has earned. */
export function earnedBy(achievements: Achievements): readonly RewardCode[] {
  return progressOf(achievements)
    .filter(({ share }) => share === 1)
    .map(({ reward }) => reward.code);
}

/**
 * Chooses the rewards that come next: those furthest on, and only the next one of each kind, so that three different things to
 * look forward to stand there. A day of the calendar is none of them: nobody can hurry it.
 *
 * @param has - The codes that the reader has already.
 */
export function nextRewards(
  achievements: Achievements,
  has: ReadonlySet<string>,
  most: number,
): readonly RewardProgress[] {
  const open = progressOf(achievements).filter(
    ({ reward }) => !has.has(reward.code) && reward.group !== "specialDays",
  );
  const nextOfEach = [...Map.groupBy(open, ({ reward }) => reward.counts).values()].flatMap(
    ([first]) => first ?? [],
  );
  return nextOfEach.toSorted((a, b) => b.share - a.share).slice(0, most);
}
