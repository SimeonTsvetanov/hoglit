// Storage step 29. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins `bookNumber` and `bookListChoice`: how the server names a book, and whether it may keep the list of them. */
export const profileBooksStep: StorageStep = {
  number: 29,
  creates: { bookNumber: "all", bookListChoice: "latest" },
  changes: {},
};
