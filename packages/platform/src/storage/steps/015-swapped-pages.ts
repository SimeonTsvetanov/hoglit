// Storage step 15. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins which side the two pages of a large window stand on: one record, `app`, once the reader has chosen it. */
export const swappedPagesStep: StorageStep = {
  number: 15,
  creates: { swappedPages: "latest" },
  changes: {},
};
