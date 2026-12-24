// Storage step 11. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins what is kept about a hint that is shown once: one record for each, under the module and the name of the hint. */
export const hintStep: StorageStep = {
  number: 11,
  creates: { hint: "latest" },
  changes: {},
};
