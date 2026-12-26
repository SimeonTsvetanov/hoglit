// What the app remembers about the first run. `feature.onboarding` shows it; the record stands here, because a backup of
// somebody who was through it brings that along (`feature.backup`).
import { defineRecord, type RecordKind } from "@app/core/contracts";
import * as z from "zod/mini";

/** What is kept of the first run. */
export interface FirstRun {
  readonly isDone: boolean;
  /** The step at which it was left, while it is not done: one of `use-steps.ts`. A name that is gone counts as the first step. */
  readonly step?: string | undefined;
}

/**
 * Whether the reader has finished the first run: one record, under the id `app`. Until the first step is done there is none.
 *
 * The version is the number of the last storage step that changed the kind: `storage/steps/017-first-run-step.ts`.
 *
 * @example
 * const kept = await context.bodyOf(storagePort).read(FIRST_RUN, "app");
 * const isDone = kept.ok && kept.value?.isDone === true;
 */
export const FIRST_RUN: RecordKind<FirstRun> = defineRecord({
  name: "firstRun",
  version: 17,
  fields: { isDone: z.boolean(), step: z.optional(z.string()) },
});
