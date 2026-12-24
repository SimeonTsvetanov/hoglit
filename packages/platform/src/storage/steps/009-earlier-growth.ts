// Storage step 9. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins the sum that stays of deleted sessions. It waits for the first book, because without a session it is not written. */
export const earlierGrowthStep: StorageStep = {
  number: 9,
  creates: { earlierGrowth: "latest" },
  changes: {},
};
