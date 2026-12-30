// Storage step 32. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins `recordingSound`: whether the pauses of a recording are skipped, and by how much its voice is made louder. */
export const recordingSoundStep: StorageStep = {
  number: 32,
  creates: { recordingSound: "latest" },
  changes: {},
};
