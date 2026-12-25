// Storage step 24. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins the finds from the sea that the reader has taken out of the boat: one record with their number. */
export const openedFindsStep: StorageStep = {
  number: 24,
  creates: { openedFinds: "latest" },
  changes: {},
};
