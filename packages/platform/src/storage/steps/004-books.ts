// Storage step 4. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/**
 * Begins the books: the book on the shelf, its editions, and the original file of each. One step, because an import
 * writes all three.
 */
export const booksStep: StorageStep = {
  number: 4,
  creates: { book: "latest", edition: "latest", file: "latest" },
  changes: {},
};
