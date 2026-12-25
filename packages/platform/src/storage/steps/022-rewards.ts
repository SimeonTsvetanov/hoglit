// Storage step 22. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins the rewards: a record for each that the reader has earned, under its permanent code. */
export const rewardsStep: StorageStep = {
  number: 22,
  creates: { reward: "latest" },
  changes: {},
};
