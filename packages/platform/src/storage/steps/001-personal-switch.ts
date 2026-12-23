// Storage step 1. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins the storage with the reader's own switches: one record per module that the reader turned on or off. */
export const personalSwitchStep: StorageStep = {
  number: 1,
  creates: { personalSwitch: "latest" },
  changes: {},
};
