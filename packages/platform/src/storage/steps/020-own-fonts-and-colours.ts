// Storage step 20. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins what a reader adds to the pages: fonts, one record for each family, and pages of two colours. */
export const ownFontsAndColoursStep: StorageStep = {
  number: 20,
  creates: { ownFont: "latest", ownPageColours: "latest" },
  changes: {},
};
