// Lets a test page of our app open on the shelf, as for a reader who has been here before.
import { defineRecord } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import type { StoragePort } from "@app/platform/storage";
import * as z from "zod/mini";

/** The record of `feature.onboarding`, said once more: that module can be removed, and these pages work without it too. */
const FIRST_RUN = defineRecord({
  name: "firstRun",
  version: 3,
  fields: { isDone: z.boolean() },
});

/** Stores that the first run is done. Without it every start opens the first run over the shelf. */
export async function passFirstRun(storage: StoragePort): Promise<void> {
  valueOf(await storage.change(FIRST_RUN, "app", () => ({ isDone: true })));
}
