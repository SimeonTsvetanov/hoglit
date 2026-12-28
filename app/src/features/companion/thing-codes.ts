// What the reader can put into a cabin: a gift that a level has given, a piece of furniture from the sea, or a reward that was earned.
// A reward keeps its own code behind a prefix, so that none takes the name of another.
import {
  type FurnitureCode,
  furnitureOf,
  type GiftCode,
  type Holding,
  holdingOf,
  isFurnitureCode,
} from "@app/core/companion";
import { type RewardCode, REWARDS } from "@app/core/rewards";

/** The code under which a reward stands in the room. */
export type MedalCode = `reward-${RewardCode}`;

/** The permanent code of a thing in a cabin. */
export type ThingCode = GiftCode | FurnitureCode | MedalCode;

const REWARD_OF: ReadonlyMap<string, RewardCode> = new Map(
  REWARDS.map(({ code }) => [medalOf(code), code]),
);

/** Returns the code under which a reward stands in the room. */
export function medalOf(code: RewardCode): MedalCode {
  return `reward-${code}`;
}

/** Tells a reward from everything else. */
export const isMedal = (code: ThingCode): code is MedalCode => REWARD_OF.has(code);

/** Returns which reward it is. `undefined` for everything else. */
export const rewardIn = (code: ThingCode): RewardCode | undefined => REWARD_OF.get(code);

/** Lists the rewards that were earned as things for the room, in the order of the cabinet. */
export const medalsOf = (earned: ReadonlySet<string>): readonly MedalCode[] =>
  REWARDS.filter(({ code }) => earned.has(code)).map(({ code }) => medalOf(code));

/** Returns where a thing can be. A reward has a ribbon to hang by, and leans on a board as well. */
export function holdingOfThing(code: ThingCode): Holding {
  if (isMedal(code)) return "hangs";
  return isFurnitureCode(code) ? furnitureOf(code).holding : holdingOf(code);
}
