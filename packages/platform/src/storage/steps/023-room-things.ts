// Storage step 23. Never edited after release: a correction is a new step.
import type { StorageStep } from "../step.ts";

/** Begins the things of the room: a record for each gift that the reader has unwrapped, under its permanent code. */
export const roomThingsStep: StorageStep = {
  number: 23,
  creates: { roomThing: "latest" },
  changes: {},
};
