// Storage step 2. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins the language that the reader has chosen: one record, `app`. */
export const languageStep: StorageStep = {
  number: 2,
  creates: { language: "latest" },
  changes: {},
};
