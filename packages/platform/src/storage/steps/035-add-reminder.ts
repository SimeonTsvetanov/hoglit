// Storage step 35. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins the kind `reminder`: whether and when a phone reminds the reader of the book. */
export const addReminderStep: StorageStep = {
  number: 35,
  creates: { reminder: "latest" },
  changes: {},
};
