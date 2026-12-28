// How a reward is called as a thing for a cabin: it keeps its own code behind a prefix, so that no other thing takes its name.
import { type RewardCode, REWARDS } from "@app/core/rewards";

/** The code under which a reward stands in a cabin. */
export type MedalCode = `reward-${RewardCode}`;

const REWARD_OF: ReadonlyMap<string, RewardCode> = new Map(
  REWARDS.map(({ code }) => [medalOf(code), code]),
);

/** Returns the code under which a reward stands in a cabin. */
export function medalOf(code: RewardCode): MedalCode {
  return `reward-${code}`;
}

/** Tells a reward from everything else. */
export const isMedal = (code: string): code is MedalCode => REWARD_OF.has(code);

/** Returns which reward it is. `undefined` for everything else. */
export const rewardIn = (code: string): RewardCode | undefined => REWARD_OF.get(code);

/** Lists the rewards that were earned as things for the ship, in the order of the cabinet. */
export const medalsOf = (earned: ReadonlySet<string>): readonly MedalCode[] =>
  REWARDS.filter(({ code }) => earned.has(code)).map(({ code }) => medalOf(code));
