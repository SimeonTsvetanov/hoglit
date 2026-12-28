// Storage step 31. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins `voyage` and `cabinColours`: the highest level ever reached with the cabins that were seen, and the paints of a cabin. */
export const shipStep: StorageStep = {
  number: 31,
  creates: { voyage: "latest", cabinColours: "latest" },
  changes: {},
};
