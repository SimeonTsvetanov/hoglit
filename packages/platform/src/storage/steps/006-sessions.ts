// Storage step 6. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins the sessions: the one that goes on, and those that have ended. One step, because the first becomes the second. */
export const sessionsStep: StorageStep = {
  number: 6,
  creates: { openSession: "latest", session: "all" },
  changes: {},
};
