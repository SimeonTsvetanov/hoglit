// Storage step 25. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins what the hedgehog wears: one record with a piece for each place, and how many pieces were seen. */
export const outfitStep: StorageStep = {
  number: 25,
  creates: { outfit: "latest" },
  changes: {},
};
