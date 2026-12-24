// Days and months in both languages.
import { expect, it } from "vitest";
import { writeDay, writeMonth, writeShortMonth, writeWeekdays } from "./write-date.ts";

it("writes a day, with its year only when asked", () => {
  expect(writeDay("2026-12-22", "bg")).toBe("22 декември");
  expect(writeDay("2026-12-22", "en")).toBe("December 22");
  expect(writeDay("2025-01-01", "bg", true)).toMatch(/^1 януари 2025/);
});

it("writes a month as a heading and in short", () => {
  expect(writeMonth("2026-12", "bg")).toBe("Декември");
  expect(writeMonth("2025-02", "en", true)).toBe("February 2025");
  expect(writeShortMonth("2026-01", "bg")).toBe("яну");
});

it("begins the week on Monday", () => {
  expect(writeWeekdays("bg").map(({ short }) => short)).toEqual([
    "пн",
    "вт",
    "ср",
    "чт",
    "пт",
    "сб",
    "нд",
  ]);
  expect(writeWeekdays("en")[0]).toEqual({ short: "Mon", long: "Monday" });
});
