// Made-up reading for the tests of the numbers.
import { NO_GROWTH } from "@app/core/companion";
import type { Locator, Session, Stored } from "@app/core/contracts";
import type { ReadingRecords } from "@app/core/metrics";
import type { Fact } from "@app/core/sessions";
import * as fc from "fast-check";

/** 2026-12-23, a Wednesday. */
export const TODAY = "2026-12-23";

/** Midnight in Sofia with which 2026-12-23 begins. */
export const MIDNIGHT = 1_797_976_800_000;

const PLACE: Locator = {
  chapter: 0,
  charactersBefore: 0,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: 0,
};

/** Returns a session of `minutes`, today at 20:00 in the edition "alice-epub", with whatever is said differently. */
export function readFor(minutes: number, other: Partial<Stored<Session>> = {}): Stored<Session> {
  const startedAt = MIDNIGHT + 20 * 3_600_000;
  return {
    id: `s${String(minutes)}`,
    version: 6,
    editionId: "alice-epub",
    mode: "read",
    startedAt,
    endedAt: startedAt + minutes * 60_000,
    day: TODAY,
    timeZone: "Europe/Sofia",
    utcOffsetMinutes: 120,
    activeSeconds: minutes * 60,
    idleSeconds: 0,
    from: PLACE,
    to: PLACE,
    words: 0,
    wordSeconds: 0,
    audioSeconds: 0,
    playbackSpeed: null,
    appVersion: "0.1.0",
    ...other,
  };
}

/** Returns the fact that a book was finished. */
export function finished(bookId: string, day = TODAY): Stored<Fact> {
  return {
    id: `finished-${bookId}-${day}`,
    version: 5,
    what: "book.finished",
    at: MIDNIGHT,
    day,
    timeZone: "Europe/Sofia",
    utcOffsetMinutes: 120,
    details: { bookId },
  };
}

/** Returns all records of a reader who has the books "alice" and "walden", with whatever is said differently. */
export function recordsWith(other: Partial<ReadingRecords> = {}): ReadingRecords {
  const book = { version: 4, authors: [], addedAt: 0, isOnShelf: true };
  // As the library keeps it: a book is finished from the moment its fact is written.
  const isFinished = (id: string): boolean =>
    other.facts?.some(
      ({ what, details }) => what === "book.finished" && details["bookId"] === id,
    ) ?? false;
  const outline = {
    countingRule: 1,
    chapters: [{ characters: 10_000, words: 2_380 }],
    contents: [],
  };
  const edition = { version: 4, medium: "text", format: "epub", outline } as const;
  return {
    sessions: [],
    facts: [],
    books: [
      { ...book, id: "alice", title: "Alice", isFinished: isFinished("alice") },
      { ...book, id: "walden", title: "Walden", isFinished: isFinished("walden") },
    ],
    editions: [
      { ...edition, id: "alice-epub", bookId: "alice" },
      { ...edition, id: "walden-epub", bookId: "walden" },
    ],
    places: [
      { id: "alice-epub", version: 7, locator: PLACE, movedAt: 2 },
      { id: "walden-epub", version: 7, locator: PLACE, movedAt: 1 },
    ],
    earlierGrowth: NO_GROWTH,
    today: TODAY,
    ...other,
  };
}

const anyDay = fc.constantFrom("2026-08-01", "2026-12-20", "2026-12-21", "2026-12-22", TODAY);

const anySession = fc
  .record({
    minutes: fc.nat(200),
    id: fc.constantFrom("a", "b", "c", "d", "e", "f", "g", "h"),
    day: anyDay,
    hour: fc.nat(23),
    editionId: fc.constantFrom("alice-epub", "walden-epub", "unknown-epub"),
    mode: fc.constantFrom("read" as const, "listen" as const, "linked" as const),
    words: fc.nat(50_000),
    wordSeconds: fc.nat(12_000),
    audioSeconds: fc.nat(5_000),
    // The parts that midnight has cut, and damaged ones that lead round in a circle.
    continues: fc.option(fc.constantFrom("a", "b", "c", "before"), { nil: undefined }),
  })
  .map(({ minutes, hour, ...rest }) =>
    readFor(minutes, {
      ...rest,
      startedAt: MIDNIGHT + hour * 3_600_000,
      playbackSpeed: rest.audioSeconds > 0 ? 1.5 : null,
    }),
  );

/** Whatever a reader may have done in a few days. */
export const anyRecords: fc.Arbitrary<ReadingRecords> = fc
  .record({
    sessions: fc.uniqueArray(anySession, { selector: ({ id }) => id }),
    facts: fc.uniqueArray(
      fc.tuple(fc.constantFrom("alice", "walden"), anyDay).map(([id, day]) => finished(id, day)),
      { selector: ({ id }) => id },
    ),
  })
  .map(recordsWith);
