// Storage step 10. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/**
 * Begins the mark of a book that is being opened, so that one which ends the app is not opened again by itself. It waits for
 * the first book, because without one nothing is opened.
 */
export const unshownBookStep: StorageStep = {
  number: 10,
  creates: { unshownBook: "latest" },
  changes: {},
};
