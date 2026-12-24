// What a month and a year show, and where one can go from them.
import { NO_GROWTH } from "@app/core/companion";
import type { Session, SessionMode, Stored } from "@app/core/contracts";
import type { ReadingRecords } from "@app/core/metrics";
import { describe, expect, it } from "vitest";
import {
  daysOfYear,
  monthsOf,
  neighboursOfMonth,
  neighboursOfYear,
  summarise,
  tellDay,
  weeksOf,
} from "./periods.ts";
import { countAllDays, listTotals } from "./total.ts";

const PLACE = {
  chapter: 0,
  charactersBefore: 0,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: 0,
};

function sessionOn(
  day: string,
  minutes: number,
  mode: SessionMode = "read",
  bookId = "alice",
): Stored<Session> {
  const startedAt = Date.parse(`${day}T20:00:00Z`);
  return {
    id: `${day}-${mode}-${bookId}`,
    version: 6,
    editionId: `${bookId}-epub`,
    mode,
    startedAt,
    endedAt: startedAt + minutes * 60_000,
    day,
    timeZone: "UTC",
    utcOffsetMinutes: 0,
    activeSeconds: minutes * 60,
    idleSeconds: 0,
    from: PLACE,
    to: PLACE,
    words: 0,
    wordSeconds: 0,
    audioSeconds: 0,
    playbackSpeed: null,
    appVersion: "0.1.0",
  };
}

const book = { version: 4, authors: [], addedAt: 0, isOnShelf: true, isFinished: false };
const NOBODY: ReadingRecords = {
  sessions: [],
  facts: [],
  books: [
    { ...book, id: "alice", title: "Alice" },
    { ...book, id: "walden", title: "Walden" },
  ],
  editions: ["alice", "walden"].map((bookId) => ({
    id: `${bookId}-epub`,
    bookId,
    version: 4,
    medium: "text",
    format: "epub",
    outline: { countingRule: 1, chapters: [{ characters: 10_000, words: 2_380 }], contents: [] },
  })),
  places: [],
  earlierGrowth: NO_GROWTH,
  today: "2026-12-23",
};
const reader: ReadingRecords = {
  ...NOBODY,
  sessions: [
    sessionOn("2025-11-30", 60),
    sessionOn("2026-12-01", 30),
    sessionOn("2026-12-22", 10),
    sessionOn("2026-12-22", 40, "listen", "walden"),
    sessionOn("2026-12-23", 120),
  ],
};

describe("a month", () => {
  it("adds up its days, and counts them out of those that have passed", () => {
    expect(summarise(reader, { from: "2026-12-01", to: "2026-12-31" })).toEqual({
      seconds: 200 * 60,
      heardSeconds: 40 * 60,
      daysWithBook: 3,
      daysThatCount: 23,
      booksFinished: 0,
      hour: 20,
    });
  });

  it("has weeks from Monday, and larger dots for longer days", () => {
    const weeks = weeksOf(reader, "2026-12");
    expect(weeks).toHaveLength(5);
    expect(weeks[0]?.map((one) => one?.day)).toEqual([
      undefined,
      ...["01", "02", "03", "04", "05", "06"].map((day) => `2026-12-${day}`),
    ]);
    expect(weeks[0]?.[1]).toMatchObject({ hasBook: true, size: 0.5 });
    expect(weeks[3]?.[2]).toMatchObject({ day: "2026-12-23", size: 1 });
    expect(weeks[4]?.at(-1)).toBeUndefined();
  });

  it("tells a day with both books, the longer one first", () => {
    expect(tellDay(reader, "2026-12-22")).toEqual({
      day: "2026-12-22",
      seconds: 50 * 60,
      heardSeconds: 40 * 60,
      titles: ["Walden", "Alice"],
    });
  });
});

it("a year has twelve months, the longest with the largest circle", () => {
  const months = monthsOf(reader, "2026");
  expect(months).toHaveLength(12);
  expect(months[11]).toMatchObject({ month: "2026-12", seconds: 200 * 60, size: 1 });
  expect(months[0]).toMatchObject({ month: "2026-01", seconds: 0, size: 0 });
  expect(summarise(reader, daysOfYear("2025")).daysThatCount).toBe(32);
});

it("one goes back to the first day of use and forward to today, and no further", () => {
  expect(neighboursOfMonth(reader, "2026-12")).toEqual({ earlier: "2026-11", later: undefined });
  expect(neighboursOfMonth(reader, "2025-11")).toEqual({ earlier: undefined, later: "2025-12" });
  expect(neighboursOfYear(reader, "2026-02")).toEqual({ earlier: "2025-11", later: undefined });
  expect(neighboursOfYear(reader, "2025-12")).toEqual({ earlier: undefined, later: "2026-12" });
  expect(neighboursOfMonth(NOBODY, "2026-12")).toEqual({ earlier: undefined, later: undefined });
});

describe("the total", () => {
  it("lists what there is, and tells listening apart", () => {
    const lines = listTotals(reader).map(({ label, amount }) => [label, amount]);
    expect(lines).toContainEqual(["total.time", 260 * 60]);
    expect(lines).toContainEqual(["total.heard", 40 * 60]);
    expect(lines).toContainEqual(["total.longestRow", 2]);
    expect(lines.map(([label]) => label)).not.toContain("total.finished");
    expect(countAllDays(reader)).toBe(389);
  });

  it("has no line for who has not begun, and none for listening alone where there is none", () => {
    expect(listTotals(NOBODY)).toEqual([]);
    const oneDay = { ...NOBODY, sessions: [sessionOn("2026-12-23", 30)] };
    const labels = listTotals(oneDay).map(({ label }) => label);
    expect(labels).not.toContain("total.read");
    expect(labels).not.toContain("total.longestRow");
  });
});
