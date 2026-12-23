// Storage step 7. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins the places: where the reader is in each edition. */
export const placesStep: StorageStep = {
  number: 7,
  creates: { place: "latest" },
  changes: {},
};
