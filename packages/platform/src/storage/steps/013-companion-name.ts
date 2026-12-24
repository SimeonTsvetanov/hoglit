// Storage step 13. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins the name of the hedgehog: one record, `app`, once the reader has chosen one. */
export const companionNameStep: StorageStep = {
  number: 13,
  creates: { companionName: "latest" },
  changes: {},
};
