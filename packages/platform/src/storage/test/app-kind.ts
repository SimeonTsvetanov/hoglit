// A kind of the app itself, for the tests that a body reads with the app's own steps when none are handed over.
import { defineRecord } from "@app/core/contracts";
import { STORAGE_STEPS } from "../steps/list.ts";

const NAME = "personalSwitch";

// Looked up, so that the tests stay true after the next step.
const lastStep = STORAGE_STEPS.findLast(
  ({ creates, changes }) => NAME in creates || NAME in changes,
);

/** The reader's own switches in their version of today. With any steps but the app's own, every call rejects this kind. */
export const APP_KIND = defineRecord({ name: NAME, version: lastStep?.number ?? 0, fields: {} });
