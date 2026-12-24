// Storage step 17. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Nothing in an old record changes: whoever has finished the first run has finished it. */
const asItWas = (): Readonly<Record<string, unknown>> => ({});

/** Lets the first run say at which step it was left, so that it goes on there. */
export const firstRunPlaceStep: StorageStep = {
  number: 17,
  creates: {},
  changes: { firstRun: asItWas },
};
