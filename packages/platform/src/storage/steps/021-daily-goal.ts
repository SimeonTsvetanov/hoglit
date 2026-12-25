// Storage step 21. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins the goal of a day: one record, `app`, once the reader has chosen another than the usual one. */
export const dailyGoalStep: StorageStep = {
  number: 21,
  creates: { dailyGoal: "latest" },
  changes: {},
};
