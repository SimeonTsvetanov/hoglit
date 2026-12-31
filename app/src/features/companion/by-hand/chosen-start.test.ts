import { expect, it } from "vitest";
import { fitStart, isLatest } from "./chosen-start.ts";

const at = (hour: number, minute: number): Parameters<typeof fitStart>[2] => ({
  at: Date.UTC(2027, 0, 1, hour - 2, minute),
  timeZone: "Europe/Sofia",
  utcOffsetMinutes: 120,
});

it("ends just now as long as nothing is chosen", () => {
  expect(fitStart(undefined, 30, at(20, 50))).toEqual({ day: "2027-01-01", minute: 20 * 60 + 15 });
});

it("keeps what was chosen, also of a year ago", () => {
  const chosen = { day: "2025-02-28", minute: 23 * 60 + 45 };
  expect(fitStart(chosen, 240, at(20, 50))).toEqual(chosen);
});

it("never ends in the future", () => {
  const evening = { day: "2027-01-01", minute: 22 * 60 };
  expect(fitStart(evening, 60, at(20, 50))).toEqual({ day: "2027-01-01", minute: 19 * 60 + 45 });
});

it("goes back over midnight and over the turn of a year", () => {
  expect(fitStart(undefined, 60, at(0, 20))).toEqual({ day: "2026-12-31", minute: 23 * 60 + 15 });
});

it("knows when no later beginning is left", () => {
  const today = "2027-01-01";
  expect(isLatest({ day: today, minute: 20 * 60 + 15 }, 30, at(20, 50))).toBe(true);
  expect(isLatest({ day: today, minute: 20 * 60 }, 30, at(20, 50))).toBe(false);
  expect(isLatest({ day: "2026-12-30", minute: 23 * 60 + 45 }, 30, at(20, 50))).toBe(true);
});
