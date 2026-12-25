// Storage step 27. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins `readingVoice`: who reads each language aloud, and how fast. */
export const readingVoiceStep: StorageStep = {
  number: 27,
  creates: { readingVoice: "latest" },
  changes: {},
};
