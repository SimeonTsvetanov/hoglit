import { expect, it } from "vitest";
import { seasonAt } from "./season.ts";

const inMonth = (month: number, timeZone: string) =>
  seasonAt({ at: Date.UTC(2026, month - 1, 15), timeZone, utcOffsetMinutes: 0 });

it("follows the months, half a year apart north and south of the equator", () => {
  const months = [12, 2, 3, 5, 6, 8, 9, 11];
  expect(months.map((month) => inMonth(month, "Europe/Sofia"))).toEqual([
    "winter",
    "winter",
    "spring",
    "spring",
    "summer",
    "summer",
    "autumn",
    "autumn",
  ]);
  expect(months.map((month) => inMonth(month, "Australia/Sydney"))).toEqual([
    "summer",
    "summer",
    "autumn",
    "autumn",
    "winter",
    "winter",
    "spring",
    "spring",
  ]);
});

it("is always summer in the tropics, and where the zone does not say where it is", () => {
  expect(inMonth(1, "Asia/Singapore")).toBe("summer");
  expect(inMonth(1, "UTC")).toBe("summer");
});

it("goes by the date of the reader and not by that of Greenwich", () => {
  const at = Date.UTC(2026, 10, 30, 23);
  expect(seasonAt({ at, timeZone: "Europe/Sofia", utcOffsetMinutes: 120 })).toBe("winter");
});
