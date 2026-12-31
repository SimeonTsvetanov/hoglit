import type { Session, Stored } from "@app/core/contracts";
import { writeByHand } from "@app/core/sessions";
import { expect, it } from "vitest";
import { dayBefore, listWritten, minutesWritten } from "./written-days.ts";

const write = (id: string, minutes: number, daysAgo: number): Stored<Session> => {
  const at = Date.UTC(2027, 0, 1 - daysAgo, 10);
  const start = { at, timeZone: "Europe/Sofia", utcOffsetMinutes: 120 };
  const { fields } = writeByHand({ minutes, mode: "read", start }, { id, appVersion: "test" });
  return { id, version: 1, ...fields };
};
const ALL = [write("old", 60, 2), write("yesterday", 30, 1), write("today", 15, 0)];

it("goes back over the turn of a year", () => {
  expect(dayBefore("2027-01-01")).toBe("2026-12-31");
});

it("lists all of it, the newest first, and adds up one day", () => {
  expect(listWritten(ALL).map(({ id }) => id)).toEqual(["today", "yesterday", "old"]);
  expect(minutesWritten(ALL, "2026-12-31")).toBe(30);
});

it("leaves out what a screen has counted", () => {
  const counted = ALL.map((session) => ({ ...session, editionId: "alice" }));
  expect(listWritten(counted)).toEqual([]);
  expect(minutesWritten(counted, "2027-01-01")).toBe(0);
});
