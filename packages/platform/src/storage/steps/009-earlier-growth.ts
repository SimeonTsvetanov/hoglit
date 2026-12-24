// Storage step 9. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins the sum that stays of deleted sessions. */
export const earlierGrowthStep: StorageStep = {
  number: 9,
  creates: { earlierGrowth: "latest" },
  changes: {},
};
