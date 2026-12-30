import { NO_GROWTH } from "@app/core/companion";
import type { ReadingRecords } from "@app/core/metrics";
import { writeByHand } from "@app/core/sessions";
import { expect, it } from "vitest";
import { numbersOf, yearsWithBooks, yearToTell } from "./year-numbers.ts";

const read = (day: string, minutes: number): ReadingRecords["sessions"][number] => {
  const now = { at: Date.parse(`${day}T12:00:00Z`), timeZone: "UTC", utcOffsetMinutes: 0 };
  const time = { minutes, mode: "read", daysAgo: 0 } as const;
  const { id, fields } = writeByHand(time, { id: day, now, appVersion: "test" });
  return { id, version: 1, ...fields };
};
const RECORDS: ReadingRecords = {
  sessions: [read("2026-02-03", 50), read("2026-12-31", 95), read("2027-01-01", 30)],
  facts: [],
  books: [],
  editions: [],
  places: [],
  earlierGrowth: NO_GROWTH,
  today: "2027-01-02",
};

it("adds up one year in whole hours, month by month", () => {
  expect(numbersOf(RECORDS, "2026")).toMatchObject({ seconds: 7200, days: 2, books: 0, row: 1 });
  const { months } = numbersOf(RECORDS, "2026");
  expect(months).toHaveLength(12);
  expect([months[1], months[11]]).toEqual([3000, 5700]);
});

it("keeps the minutes of a year that has less than an hour", () => {
  expect(numbersOf(RECORDS, "2027").seconds).toBe(1800);
});

it("tells of the year that has just ended in January, and later of this one", () => {
  const years = yearsWithBooks(RECORDS);
  expect(years).toEqual(["2027", "2026"]);
  expect(yearToTell(years, "2027-01-20")).toBe("2026");
  expect(yearToTell(years, "2027-02-01")).toBe("2027");
  expect(yearToTell([], "2027-01-20")).toBeUndefined();
});
