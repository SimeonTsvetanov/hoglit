// Storage step 34. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins the shelves that the reader makes: one record for each, with its name and its books. */
export const addOwnShelvesStep: StorageStep = {
  number: 34,
  creates: { ownShelf: "latest" },
  changes: {},
};
