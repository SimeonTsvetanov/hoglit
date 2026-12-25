// What each number is for a reader whose days can be counted by hand. metric-kit.test.ts holds what is true of all of them.
import { measure, measureByDay, type MetricId, weekOf } from "@app/core/metrics";
import { describe, expect, it } from "vitest";
import { finished, MIDNIGHT, readFor, recordsWith, TODAY } from "./test/made-up-records.ts";

/** Three days with a book, a gap, and one day long ago in another book. */
const reader = recordsWith({
  sessions: [
    readFor(30, { words: 6_000, wordSeconds: 1_500 }),
    readFor(10, { id: "morning", startedAt: MIDNIGHT + 8 * 3_600_000 - 300_000, words: 2_000 }),
    readFor(20, { id: "monday", day: "2026-12-21" }),
    readFor(40, { id: "tuesday", day: "2026-12-22" }),
    readFor(90, { id: "sunday", day: "2026-12-20", editionId: "alice-epub" }),
    readFor(5, { id: "long ago", day: "2026-08-01", editionId: "walden-epub" }),
  ],
  facts: [finished("alice"), finished("alice", "2026-12-22")],
  // The storage has forgotten the book. The fact counts, and what was read in it too.
  books: recordsWith().books.filter(({ id }) => id !== "alice"),
});

describe("the numbers of a reader", () => {
  it.each<[MetricId, number | undefined]>([
    ["time.read", 195 * 60],
    ["time.listened", 0],
    ["time.total", 195 * 60],
    ["days.active", 5],
    ["days.longestRow", 4],
    ["days.currentRow", 4],
    ["books.started", 2],
    ["books.finished", 1],
    ["books.abandoned", 1],
    ["words.read", 8_000],
    ["pages.estimated", 32],
    // 6,000 words in 25 minutes, and the first speed counts for ten.
    ["speed.words", 239],
    ["speed.playback", 0],
    ["sessions.count", 6],
    ["sessions.longest", 90 * 60],
    ["sessions.average", 32.5 * 60],
    ["hour.favourite", 20],
    ["weekday.favourite", 6],
    ["notes.made", 0],
    // Six active days: 40 min 35, 20, 40 min 35, 90 min 60 and 5.
    ["growth.units", 167.5],
    ["growth.level", 7],
    ["book.timeSpent", undefined],
  ])("%s is %s", (id, number) => {
    expect(measure(id, reader)).toBe(number);
  });

  it("are asked about some days", () => {
    const week = { days: weekOf(TODAY) };
    expect(measure("time.total", reader, week)).toBe(100 * 60);
    expect(measure("time.total", reader, { days: { from: TODAY, to: TODAY } })).toBe(40 * 60);
  });

  it("are asked about one book", () => {
    const [alice, walden] = [{ bookId: "alice" }, { bookId: "walden" }];
    expect(measure("book.timeSpent", reader, walden)).toBe(5 * 60);
    expect(measure("book.daysToFinish", reader, alice)).toBe(3);
    expect(measure("book.daysToFinish", reader, walden)).toBeUndefined();
    // 2,380 words at the 238 a minute of a reader about whom nothing is known.
    expect(measure("book.timeLeft", reader, walden)).toBe(600);
  });

  it("are asked for each day", () => {
    const days = measureByDay("time.total", reader);
    expect(days.get(TODAY)).toBe(40 * 60);
    expect(days.get("2026-12-20")).toBe(90 * 60);
    expect(days.size).toBe(5);
  });
});

it("a book that is marked as not finished again does not count as finished", () => {
  const books = recordsWith().books.map((book) => ({ ...book, isFinished: book.id === "walden" }));
  const facts = [finished("alice"), finished("walden")];
  expect(measure("books.finished", recordsWith({ books, facts }))).toBe(1);
});

describe("the days in a row", () => {
  const readOn = (...days: string[]) =>
    recordsWith({ sessions: days.map((day) => readFor(10, { id: day, day })) });

  it("go on until the day after is over", () => {
    expect(measure("days.currentRow", readOn("2026-12-21", "2026-12-22"))).toBe(2);
    expect(measure("days.currentRow", readOn("2026-12-20", "2026-12-21"))).toBe(0);
  });

  it("do not count a day with less than a minute, in however many looks", () => {
    const looks = [readFor(0, { id: "one", activeSeconds: 29 }), readFor(0, { activeSeconds: 30 })];
    expect(measure("days.active", recordsWith({ sessions: looks }))).toBe(0);
  });
});

it("counts a session that midnight has cut as one", () => {
  const night = [
    readFor(20, { id: "before", day: "2026-12-22" }),
    readFor(30, { id: "after", continues: "before" }),
  ];
  const records = recordsWith({ sessions: night });
  expect(measure("sessions.count", records)).toBe(1);
  expect(measure("sessions.longest", records)).toBe(50 * 60);
  expect(measure("days.active", records)).toBe(2);
});
