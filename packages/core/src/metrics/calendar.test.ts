// Counting with days.
import { weekOf } from "@app/core/metrics";
import * as fc from "fast-check";
import { expect, it } from "vitest";
import { numberOfDay, weekdayOf, weeksOfMonth, writeDay } from "./calendar.ts";

it("knows the number of every day that it writes, from 1970 to 2199", async () => {
  await fc.assert(
    fc.property(fc.nat(numberOfDay("2199-12-31")), (dayNumber) => {
      expect(numberOfDay(writeDay(dayNumber))).toBe(dayNumber);
    }),
  );
});

it.each([
  ["1970-01-01", 0, 3],
  ["2000-02-29", 11_016, 1],
  ["2026-12-23", 20_810, 2],
])("%s is day %i, and weekday %i from Monday on", (day, dayNumber, weekday) => {
  expect(numberOfDay(day)).toBe(dayNumber);
  expect(weekdayOf(day)).toBe(weekday);
});

it.each([
  ["2026-12-23", "2026-12-21", "2026-12-27"],
  ["2026-12-21", "2026-12-21", "2026-12-27"],
  ["2027-01-03", "2026-12-28", "2027-01-03"],
])("puts %s into the week from %s to %s", (day, from, to) => {
  expect(weekOf(day)).toEqual({ from, to });
});

it("divides a month into weeks from Monday on", () => {
  const february = weeksOfMonth("2027-02"); // it begins on a Monday and has 28 days
  expect(february).toHaveLength(4);
  expect(february[3]?.[6]).toBe("2027-02-28");
  const august = weeksOfMonth("2026-08"); // it begins on a Saturday
  expect(august).toHaveLength(6);
  expect(august[0]?.slice(4)).toEqual([undefined, "2026-08-01", "2026-08-02"]);
  expect(august[5]?.slice(0, 2)).toEqual(["2026-08-31", undefined]);
});
