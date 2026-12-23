// Storage step 3. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins what is kept about the first run: one record, `app`, once the reader has finished it. */
export const firstRunStep: StorageStep = {
  number: 3,
  creates: { firstRun: "latest" },
  changes: {},
};
