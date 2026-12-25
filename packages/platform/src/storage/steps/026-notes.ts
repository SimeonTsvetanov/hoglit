// Storage step 26. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins the notes: a record for each bookmark and each highlight, with what the reader has written to it. */
export const notesStep: StorageStep = {
  number: 26,
  creates: { note: "latest" },
  changes: {},
};
