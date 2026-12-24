// The three kinds that hold what somebody has read. Why each field is there: docs/adr/001-what-a-reader-keeps.md.
import * as z from "zod/mini";
import {
  defineFact,
  defineRecord,
  type FactKind,
  filledTextField,
  type RecordKind,
  refusalOf,
  type SchemasOf,
  type Session,
  SESSION_FIELDS,
  wholeNumberField,
} from "../contracts/index.ts";
import type { LocalTime } from "./moment.ts";

/** Whatever JSON can hold. */
type Json = z.core.util.JSONType;

/** Something that happened, apart from reading itself: a book was added, the hedgehog got its name. */
export interface Fact extends LocalTime {
  /** The name of the event, such as "book.finished". Any text, so that a fact of a later wave is no damage to an older app. */
  readonly what: string;
  /** Milliseconds since 1970-01-01 UTC. */
  readonly at: number;
  /** What the event carried. Any names and values, for the same reason. */
  readonly details: Readonly<Record<string, Json>>;
}

/** The storage step that began the facts. */
const FACTS_STEP = 5;
/** The storage step that gave a place in a recording its seconds. The sessions began with step 6. */
const SESSIONS_STEP = 16;

const DETAILS_REFUSAL = refusalOf("details", "an object with what the event carried");

/** The kind `fact`. A wrong fact is corrected by a newer one. */
export const FACT: FactKind<Fact> = defineFact({
  name: "fact",
  version: FACTS_STEP,
  fields: {
    what: filledTextField("what"),
    at: wholeNumberField("at", { min: 0 }),
    // The day means the same as in a session, so it is checked by the same rule.
    day: SESSION_FIELDS.day,
    timeZone: SESSION_FIELDS.timeZone,
    utcOffsetMinutes: SESSION_FIELDS.utcOffsetMinutes,
    details: z.record(z.string(), z.json(), DETAILS_REFUSAL),
  } satisfies SchemasOf<Fact>,
});

/** The kind `session`: one that has ended. */
export const SESSION: FactKind<Session> = defineFact({
  name: "session",
  version: SESSIONS_STEP,
  fields: SESSION_FIELDS,
});

/**
 * The kind `openSession`: one that goes on, saved again and again. It has the id and all fields of the session it will be, so
 * after a crash it is added as a {@link SESSION} just as it is: nothing is counted for the time that nobody saw.
 */
export const OPEN_SESSION: RecordKind<Session> = defineRecord({
  name: "openSession",
  version: SESSIONS_STEP,
  fields: SESSION_FIELDS,
});
