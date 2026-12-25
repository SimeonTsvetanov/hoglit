// The three kinds that keep something of the hedgehog itself. Why each field is there: docs/adr/001-what-a-reader-keeps.md.
import {
  defineRecord,
  filledTextField,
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

/** The storage step that began the name. */
const COMPANION_NAME_STEP = 13;

/** The id of the only record of {@link COMPANION_NAME}. */
export const COMPANION_NAME_ID = "app";

/**
 * The kind `companionName`: what the reader calls the hedgehog. It is not there before the reader has chosen or kept a name.
 * Whoever writes it sends `companion.renamed`.
 */
export const COMPANION_NAME: RecordKind<{ readonly name: string }> = defineRecord({
  name: "companionName",
  version: COMPANION_NAME_STEP,
  fields: { name: filledTextField("name") },
});

/** The storage step that began the goal of a day. */
const DAILY_GOAL_STEP = 21;

/** The id of the only record of {@link DAILY_GOAL}. */
export const DAILY_GOAL_ID = "app";

/**
 * The kind `dailyGoal`: how many minutes a day the reader wants to read. It is not there before another than `USUAL_GOAL` was
 * chosen, so the usual one can improve for everybody who never chose. The latest wins: no number of the past depends on it.
 */
export const DAILY_GOAL: RecordKind<{ readonly minutes: number }> = defineRecord({
  name: "dailyGoal",
  version: DAILY_GOAL_STEP,
  fields: { minutes: wholeNumberField("minutes", { min: 1 }) },
});
