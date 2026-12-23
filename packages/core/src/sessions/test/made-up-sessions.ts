// Days, places, books and readers for the tests of this module.
import type { Locator, Outline } from "@app/core/contracts";
import {
  continueSession,
  endSession,
  type Moment,
  type RunningSession,
  type Seen,
  type SessionRecord,
  startSession,
} from "@app/core/sessions";

/** One minute in milliseconds. */
export const MINUTE = 60_000;

/** 2026-12-23, 23:58 in Sofia. In London it is 21:58, and in Tokyo already the next morning, 6:58. */
export const LATE_EVENING = 1_798_063_080_000;

const OFFSETS = {
  "Europe/Sofia": 120,
  "Europe/London": 0,
  "Asia/Tokyo": 540,
  "America/New_York": -300,
};

/** A time zone that the tests travel to. */
export type Zone = keyof typeof OFFSETS;

/** The time zones that the tests travel to. */
export const ZONES: readonly Zone[] = [
  "Europe/Sofia",
  "Europe/London",
  "Asia/Tokyo",
  "America/New_York",
];

/** Returns the moment so many minutes after {@link LATE_EVENING}, on a clock in the zone. */
export function minutesLater(minutes: number, timeZone: Zone = "Europe/Sofia"): Moment {
  return { at: LATE_EVENING + minutes * MINUTE, timeZone, utcOffsetMinutes: OFFSETS[timeZone] };
}

/** Two short chapters and a long one, of 100 characters for every 20 words. The contents name the first and the last. */
export const OUTLINE: Outline = {
  countingRule: 1,
  chapters: [
    { characters: 1_000, words: 200 },
    { characters: 1_000, words: 200 },
    { characters: 50_000, words: 10_000 },
  ],
  contents: [
    { title: "One", depth: 0, chapter: 0, charactersBefore: 100 },
    { title: "Two", depth: 0, chapter: 2, charactersBefore: 0 },
  ],
};

/** Returns a place in {@link OUTLINE}. */
export function placeAt(chapter: number, charactersBefore: number): Locator {
  const length = OUTLINE.chapters[chapter]?.characters ?? charactersBefore;
  return {
    chapter,
    charactersBefore,
    countingRule: 1,
    around: { before: "", after: "" },
    progress: Math.min(1, charactersBefore / length),
  };
}

/** Opens the book at its beginning. The id of the session is "s1"; the parts after midnight are "s2", "s3" and so on. */
export function openBook(now: Moment): RunningSession {
  return startSession({ id: "s1", editionId: "e1", from: placeAt(0, 0), appVersion: "0.1.0" }, now);
}

/** One line of a story: when, and what was seen. */
export type StoryLine = readonly [now: Moment, seen: Seen];

/** Opens the book, lets everything in the story happen, and closes it. Returns all that is stored. */
export function readStory(
  opened: Moment,
  story: readonly StoryLine[],
  closed: Moment,
): readonly SessionRecord[] {
  let running = openBook(opened);
  const makeId = countIds();
  const stored: SessionRecord[] = [];
  for (const [now, seen] of story) {
    const progress = continueSession(running, { seen, now, makeId });
    ({ running } = progress);
    stored.push(...progress.ended);
  }
  return [...stored, ...endSession(running, { now: closed, makeId })];
}

/** Nothing but a look at the clock. */
export const CHECK: Seen = { kind: "check" };
/** A touch of the page. */
export const TOUCH: Seen = { kind: "touch" };

/** The page went out of sight. */
export const HIDE: Seen = { kind: "hide" };

/** A turn to a place of {@link OUTLINE}. */
export function turnTo(chapter: number, charactersBefore: number): Seen {
  return { kind: "turn", to: placeAt(chapter, charactersBefore), outline: OUTLINE };
}

/** A jump to a place of {@link OUTLINE}, as from the contents or a link. */
export function jumpTo(chapter: number, charactersBefore: number): Seen {
  return { kind: "jump", to: placeAt(chapter, charactersBefore) };
}

/** Returns a function that makes the ids "s2", "s3" and so on, a new one at each call. */
export function countIds(): () => string {
  let ids = 1;
  return () => `s${String((ids += 1))}`;
}
