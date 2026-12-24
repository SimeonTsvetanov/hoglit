// The numbers of a month, a year and a day, as the calendar shows them.
import {
  booksOn,
  countDays,
  daysOfMonth,
  daysThatCount,
  firstDayOf,
  measureByDay,
  measureByMonth,
  moveMonth,
} from "@app/core/metrics";
import { describe, expect, it } from "vitest";
import { finished, readFor, recordsWith, TODAY } from "./test/made-up-records.ts";

const reader = recordsWith({
  sessions: [
    readFor(30),
    readFor(40, { id: "walden", editionId: "walden-epub" }),
    readFor(5, { id: "gone", editionId: "nobody-knows" }),
    readFor(20, { id: "before", day: "2026-12-10" }),
    readFor(10, { id: "autumn", day: "2026-11-30", mode: "listen" }),
  ],
  facts: [finished("alice", "2026-10-02"), finished("walden", TODAY)],
});

it.each([
  ["2026-12", 1, "2027-01"],
  ["2026-01", -1, "2025-12"],
  ["2026-05", -17, "2024-12"],
])("moves %s by %i to %s", (month, by, moved) => {
  expect(moveMonth(month, by)).toBe(moved);
});

it.each([
  ["2028-02", 29],
  ["2026-02", 28],
  ["2026-12", 31],
])("gives %s %i days", (month, count) => {
  expect(countDays(daysOfMonth(month))).toBe(count);
});

describe("the days that count", () => {
  it("begin with the first day of use, also when nothing was read on it", () => {
    expect(firstDayOf(reader)).toBe("2026-10-02");
    expect(daysThatCount(reader, daysOfMonth("2026-10"))).toBe(30);
  });

  it("end today, and there are none before the first day or in a month to come", () => {
    expect(daysThatCount(reader, daysOfMonth("2026-12"))).toBe(23);
    expect(daysThatCount(reader, daysOfMonth("2026-09"))).toBe(0);
    expect(daysThatCount(reader, daysOfMonth("2027-01"))).toBe(0);
  });

  it("are today alone for who begins", () => {
    expect(daysThatCount(recordsWith(), daysOfMonth("2026-12"))).toBe(1);
  });
});

describe("the parts of a year", () => {
  it("are asked for by the month, also one in which a book was only finished", () => {
    expect(measureByMonth("time.total", reader).get("2026-12")).toBe(95 * 60);
    expect([...measureByMonth("books.finished", reader)].toSorted()).toEqual([
      ["2026-10", 1],
      ["2026-11", 0],
      ["2026-12", 1],
    ]);
  });

  it("are asked for by the day of one month", () => {
    const days = measureByDay("time.total", reader, daysOfMonth("2026-11"));
    expect([...days]).toEqual([["2026-11-30", 600]]);
  });
});

it("names the books of a day, the longest first, without one that nobody knows", () => {
  expect(booksOn(reader, { from: TODAY, to: TODAY })).toEqual(["walden", "alice"]);
});
