// Storage step 12. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins what the reader has chosen for the pages: one record of the reader, and one for each book that was opened. */
export const readingSettingsStep: StorageStep = {
  number: 12,
  creates: { readingSettings: "latest" },
  changes: {},
};
