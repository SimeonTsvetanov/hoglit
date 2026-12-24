// Storage step 14. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins the look of the app: one record, `app`, once the reader has chosen one. */
export const lookStep: StorageStep = {
  number: 14,
  creates: { look: "latest" },
  changes: {},
};
