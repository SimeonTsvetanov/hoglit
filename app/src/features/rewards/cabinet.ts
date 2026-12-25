// What stands in the cabinet: every reward with how far the reader is, which are earned, and since when.
import {
  achievementsOf,
  nextRewards,
  progressOf,
  REWARD,
  type RewardCode,
  type RewardProgress,
  type YearSeal,
  yearSealsOf,
} from "@app/core/rewards";
import type { Failure, ModuleContext } from "@app/core/contracts";
import { storagePort } from "@app/platform/storage";
import type { ReadingRecords } from "@app/core/metrics";
import { giveRewards } from "./keep-earned.ts";

/** One reward on its shelf. */
export interface ShelvedReward extends RewardProgress {
  readonly isEarned: boolean;
  /** The day it was earned. Missing for one that is not, and after the history was deleted. */
  readonly day: string | undefined;
}

/** The cabinet. */
export interface Cabinet {
  readonly rewards: readonly ShelvedReward[];
  /** Those that the reader has not seen before. */
  readonly unseen: readonly RewardCode[];
  /** Those that the reader is closest to. */
  readonly near: readonly ShelvedReward[];
  readonly seals: readonly YearSeal[];
  /** Why something is missing. */
  readonly failure: Failure | undefined;
}

/** What is known of the cabinet now. */
export type CabinetView =
  | { readonly state: "opening" }
  | { readonly state: "unreadable"; readonly failure: Failure }
  | ({ readonly state: "open" } & Cabinet);

/** So many wait under "Nearly there". */
const NEAREST = 3;

/** Gives what was earned meanwhile, and reads the cabinet. */
export async function openCabinet(context: ModuleContext): Promise<CabinetView> {
  const reading = await giveRewards(context);
  if (reading.state === "unreadable") return reading;
  const kept = await context.bodyOf(storagePort).list(REWARD);
  if (!kept.ok) return { state: "unreadable", failure: kept.error };
  const isSeen = new Map(kept.value.records.map((reward) => [reward.id, reward.isSeen]));
  return { state: "open", failure: reading.failure, ...fillCabinet(reading.records, isSeen) };
}

/**
 * Puts every reward in its place.
 *
 * @param isSeen - The rewards that are kept, each with whether the reader knows of it.
 */
export function fillCabinet(
  records: ReadingRecords,
  isSeen: ReadonlyMap<string, boolean>,
): Omit<Cabinet, "failure"> {
  const achievements = achievementsOf(records);
  const days = daysOfRewards(records);
  const shelve = (progress: RewardProgress): ShelvedReward => {
    const { code } = progress.reward;
    return { ...progress, isEarned: isSeen.has(code), day: days.get(code) };
  };
  const rewards = progressOf(achievements).map(shelve);
  return {
    rewards,
    unseen: rewards.map(({ reward }) => reward.code).filter((code) => isSeen.get(code) === false),
    near: nextRewards(achievements, new Set(isSeen.keys()), NEAREST).map(shelve),
    seals: yearSealsOf(records),
  };
}

const daysOfRewards = ({ facts }: ReadingRecords): ReadonlyMap<unknown, string> =>
  new Map(
    facts
      .filter(({ what }) => what === "reward.earned")
      .map(({ details, day }) => [details["code"], day]),
  );
