// Storage step 5. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/**
 * Begins the facts: each says that something happened, and on which day it was. A step of its own, apart from the sessions,
 * because a look can be chosen before there is a book.
 */
export const factsStep: StorageStep = {
  number: 5,
  creates: { fact: "all" },
  changes: {},
};
