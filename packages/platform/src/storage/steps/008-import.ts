// Storage step 8. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/**
 * Begins what an import remembers beside the book: the file on its way, and whether the reader's browser was asked to keep
 * the data. One step, because the first import writes both.
 */
export const importStep: StorageStep = {
  number: 8,
  creates: { arrival: "latest", persistenceRequest: "latest" },
  changes: {},
};
