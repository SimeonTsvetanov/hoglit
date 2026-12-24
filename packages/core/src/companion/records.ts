// The kind that keeps the growth of deleted sessions. Why each field is there: docs/adr/001-what-a-reader-keeps.md.
import {
  defineRecord,
  type RecordKind,
  type SchemasOf,
  wholeNumberField,
} from "../contracts/index.ts";
import type { Growth } from "./units.ts";

/** The storage step that began the kind: the version of a kind is the number of its last step. */
const EARLIER_GROWTH_STEP = 9;

/** The id of the only record of {@link EARLIER_GROWTH}. */
export const EARLIER_GROWTH_ID = "app";

/**
 * The kind `earlierGrowth`: what the sessions had earned that the reader has deleted. It is not there before the first
 * deletion, and then counts as `NO_GROWTH`.
 */
export const EARLIER_GROWTH: RecordKind<Growth> = defineRecord({
  name: "earlierGrowth",
  version: EARLIER_GROWTH_STEP,
  fields: {
    tenths: wholeNumberField("tenths", { min: 0 }),
    days: wholeNumberField("days", { min: 0 }),
  } satisfies SchemasOf<Growth>,
});
