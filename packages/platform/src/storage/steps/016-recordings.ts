// Storage step 16. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Nothing in an old record changes: none of them was about a recording. */
const asItWas = (): Readonly<Record<string, unknown>> => ({});

/**
 * Lets an edition say what a recording holds, and a place say its second in one. Begins the speed that the listener chose for a
 * recording: its id is that of the edition.
 */
export const recordingsStep: StorageStep = {
  number: 16,
  creates: { playbackSpeed: "latest" },
  changes: { edition: asItWas, place: asItWas, session: asItWas, openSession: asItWas },
};
