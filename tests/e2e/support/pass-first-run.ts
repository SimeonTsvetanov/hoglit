// Lets a test page of our app open on the shelf, as for a reader who has been here before.
import { defineRecord } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import type { StoragePort } from "@app/platform/storage";
import * as z from "zod/mini";
import { HINT } from "../../../app/src/features/reader/index.ts";

/** The record of `feature.onboarding`, said once more: that module can be removed, and these pages work without it too. */
const FIRST_RUN = defineRecord({
  name: "firstRun",
  version: 17,
  fields: { isDone: z.boolean(), step: z.optional(z.string()) },
});

/** Stores that the bands over the first book were shown. Without it they lie over the page for three seconds. */
export async function passTapHint(storage: StoragePort): Promise<void> {
  valueOf(await storage.change(HINT, "feature.reader.tap-bands", () => ({ isShown: true })));
}

/** Stores that the first run is done. Without it every start opens the first run over the shelf. */
export async function passFirstRun(storage: StoragePort): Promise<void> {
  valueOf(await storage.change(FIRST_RUN, "app", () => ({ isDone: true })));
}
