// Storage step 33. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins the goal of a year: one record for each year for which the reader has chosen a number of books. */
export const addYearGoalStep: StorageStep = {
  number: 33,
  creates: { yearGoal: "latest" },
  changes: {},
};
