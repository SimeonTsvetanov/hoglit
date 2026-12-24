// Made-up reading for the tests of the hedgehog.
import { NO_GROWTH } from "@app/core/companion";
import type { Locator, Session, Stored } from "@app/core/contracts";
import type { ReadingRecords } from "@app/core/metrics";

const MS_PER_DAY = 86_400_000;
/** 2026-12-23, a Wednesday, 20:00 UTC. */
const NOW = Date.UTC(2026, 11, 23, 20);
const PLACE: Locator = {
  chapter: 0,
  charactersBefore: 0,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: 0,
};

/** One stretch of reading. */
export interface MadeUpReading {
  readonly minutes: number;
  /** 0, or nothing said, for today. */
  readonly daysAgo?: number;
  readonly words?: number;
}

function sessionOf({ minutes, daysAgo = 0, words = 0 }: MadeUpReading, i: number): Stored<Session> {
  const startedAt = NOW - daysAgo * MS_PER_DAY;
  return {
    id: `session-${String(i)}`,
    version: 6,
    editionId: "alice-epub",
    mode: "read",
    startedAt,
    endedAt: startedAt + minutes * 60_000,
    day: new Date(startedAt).toISOString().slice(0, 10),
    timeZone: "UTC",
    utcOffsetMinutes: 0,
    activeSeconds: minutes * 60,
    idleSeconds: 0,
    from: PLACE,
    to: PLACE,
    words,
    wordSeconds: 0,
    audioSeconds: 0,
    playbackSpeed: null,
    appVersion: "0.1.0",
  };
}

/** Returns the records of a reader who has read this much, each at eight in the evening. */
export function recordsOf(readings: readonly MadeUpReading[]): ReadingRecords {
  return {
    sessions: readings.map(sessionOf),
    facts: [],
    books: [],
    editions: [],
    places: [],
    earlierGrowth: NO_GROWTH,
    today: "2026-12-23",
  };
}
