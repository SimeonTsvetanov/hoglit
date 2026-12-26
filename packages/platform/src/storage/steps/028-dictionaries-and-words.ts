// Storage step 28. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins `dictionary` and `savedWord`: what words mean, and those that the reader has looked up. */
export const dictionariesAndWordsStep: StorageStep = {
  number: 28,
  creates: { dictionary: "latest", savedWord: "latest" },
  changes: {},
};
