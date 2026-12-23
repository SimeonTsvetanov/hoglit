// One written place, for the tests that change the text around it by hand.
import { writeLocator } from "@app/core/locator";
import { readText } from "@app/samples";

/** The chapter in which the place was written. */
export const ALICE = readText("alice-1");

/** Where "Down, down, down. Would the fall never come to an end?" begins. */
export const OFFSET = ALICE.indexOf("Down, down, down. Would");

/** The place there, with 40 characters in front and 60 behind. */
export const WRITTEN = writeLocator(ALICE, { chapter: 1, offset: OFFSET });
