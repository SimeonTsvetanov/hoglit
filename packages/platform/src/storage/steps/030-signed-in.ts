// Storage step 30. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins `signedIn`: what a device remembers of the profile on our server. */
export const signedInStep: StorageStep = {
  number: 30,
  creates: { signedIn: "latest" },
  changes: {},
};
