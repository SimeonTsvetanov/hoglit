// What the app remembers about the first run.
import { defineRecord, type RecordKind } from "@app/core/contracts";
import * as z from "zod/mini";

/**
 * Whether the reader has finished the first run: one record, under the id `app`. Until then there is none.
 *
 * The version is the number of the storage step that begins the kind: `storage/steps/003-first-run.ts`.
 *
 * @example
 * const kept = await context.bodyOf(storagePort).read(FIRST_RUN, "app");
 * const isDone = kept.ok && kept.value?.isDone === true;
 */
export const FIRST_RUN: RecordKind<{ readonly isDone: boolean }> = defineRecord({
  name: "firstRun",
  version: 3,
  fields: { isDone: z.boolean() },
});
