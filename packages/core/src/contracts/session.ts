// What is stored about one stretch of reading or listening: the source of nearly every number about the reader.
// `core.sessions` makes two kinds from these fields: the open session, saved again and again, and the closed one, a fact.
import * as z from "zod/mini";
import { locatorField, type Locator } from "./locator.ts";
import { filledTextField, refusalOf, wholeNumberField, type SchemasOf } from "./stored-fields.ts";

const SESSION_MODES = ["read", "listen", "readaloud", "linked", "gamebook"] as const;

/**
 * How a book was used in a session. `readaloud`: a phone voice read the text. `linked`: text and audiobook together.
 *
 * The list is closed, because every number has to know whether a mode is reading or listening: a new mode is a storage
 * step.
 */
export type SessionMode = (typeof SESSION_MODES)[number];

/**
 * One session. No field may be left out but the last: what was not recorded can never be recovered.
 *
 * @remarks
 * Which device it was is not here (`docs/DECISIONS.md`, 2026-12-23, privacy). No check compares two fields: when somebody
 * sets the clock back while a book is open, the end lies before the start, and refusing the session would lose it. The
 * length of a session is therefore always `activeSeconds`, never the end minus the start.
 */
export interface Session {
  /** The id of the edition, which leads to the book, its author and its language. */
  readonly editionId: string;
  readonly mode: SessionMode;
  /** Milliseconds since 1970-01-01 UTC, from the clock of the device, as all times of day here. */
  readonly startedAt: number;
  /** The same clock at the end. In an open session: when it was last saved. */
  readonly endedAt: number;
  /** The day of the start as the reader's calendar had it, `YYYY-MM-DD`. Stored, so travelling moves no reading. */
  readonly day: string;
  /** The time zone at the start by its usual name, such as "Europe/Sofia". */
  readonly timeZone: string;
  /** Minutes to add to UTC for the reader's clock at the start: 120 in Sofia in winter. Core cannot ask a time zone. */
  readonly utcOffsetMinutes: number;
  /** Seconds that count as reading or listening. */
  readonly activeSeconds: number;
  /** Seconds in which the book lay open and nothing counted. */
  readonly idleSeconds: number;
  readonly from: Locator;
  readonly to: Locator;
  /** Words of the book that were read or heard. Words that were only skipped do not count. */
  readonly words: number;
  /**
   * The active seconds on the pages whose words are in `words`: both together give the speed. Not all of `activeSeconds`,
   * because a page that was opened and never turned has time and no words. A page that was open over midnight counts whole on
   * the day it was turned, like its words, so there this may be more than `activeSeconds`.
   */
  readonly wordSeconds: number;
  /** Seconds of the recording that were played: at double speed, twice the seconds on the clock. 0 without sound. */
  readonly audioSeconds: number;
  /** The average speed of what was played, 1 for the speed of the recording. `null` when nothing was played. */
  readonly playbackSpeed: number | null;
  /** The version of the app that recorded it, to find what a mistake of ours has touched. */
  readonly appVersion: string;
  /** Only when midnight has cut a session: the id of the part before this one. Both parts count as one session. */
  readonly continues?: string | undefined;
}

/** No time zone is a whole day away from UTC. */
const MOST_MINUTES_FROM_UTC = 24 * 60 - 1;
const SPEED_REFUSAL = refusalOf(
  "playbackSpeed",
  "a number above 0, or null when nothing was played",
);

/** The fields of a {@link Session}, for the kinds of `core.sessions`. */
export const SESSION_FIELDS = {
  editionId: filledTextField("editionId"),
  mode: z.enum(SESSION_MODES, refusalOf("mode", `one of ${SESSION_MODES.join(", ")}`)),
  startedAt: wholeNumberField("startedAt", { min: 0 }),
  endedAt: wholeNumberField("endedAt", { min: 0 }),
  day: z.iso.date(refusalOf("day", "a day of the calendar, written YYYY-MM-DD")),
  timeZone: filledTextField("timeZone"),
  utcOffsetMinutes: wholeNumberField("utcOffsetMinutes", {
    min: -MOST_MINUTES_FROM_UTC,
    max: MOST_MINUTES_FROM_UTC,
  }),
  activeSeconds: wholeNumberField("activeSeconds", { min: 0 }),
  idleSeconds: wholeNumberField("idleSeconds", { min: 0 }),
  from: locatorField("from"),
  to: locatorField("to"),
  words: wholeNumberField("words", { min: 0 }),
  wordSeconds: wholeNumberField("wordSeconds", { min: 0 }),
  audioSeconds: wholeNumberField("audioSeconds", { min: 0 }),
  playbackSpeed: z.nullable(z.number(SPEED_REFUSAL).check(z.gt(0, SPEED_REFUSAL))),
  appVersion: filledTextField("appVersion"),
  continues: z.optional(filledTextField("continues")),
} satisfies SchemasOf<Session>;
