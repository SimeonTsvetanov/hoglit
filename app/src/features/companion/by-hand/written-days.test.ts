import type { Session, Stored } from "@app/core/contracts";
import { type HandTime, writeByHand } from "@app/core/sessions";
import { expect, it } from "vitest";
import { dayBefore, minutesWritten, writtenLately } from "./written-days.ts";

const now = { at: Date.UTC(2027, 0, 1, 10), timeZone: "Europe/Sofia", utcOffsetMinutes: 120 };
const write = (id: string, minutes: number, daysAgo: HandTime["daysAgo"]): Stored<Session> => ({
  id,
  version: 1,
  ...writeByHand({ minutes, mode: "read", daysAgo }, { id, now, appVersion: "test" }).fields,
});
const ALL = [write("old", 60, 2), write("yesterday", 30, 1), write("today", 15, 0)];

it("goes back over the turn of a year", () => {
  expect(dayBefore("2027-01-01")).toBe("2026-12-31");
});

it("lists today and yesterday, the newest first, and adds up one day", () => {
  expect(writtenLately(ALL, "2027-01-01").map(({ id }) => id)).toEqual(["today", "yesterday"]);
  expect(minutesWritten(ALL, "2026-12-31")).toBe(30);
});

it("leaves out what a screen has counted", () => {
  const counted = ALL.map((session) => ({ ...session, editionId: "alice" }));
  expect(writtenLately(counted, "2027-01-01")).toEqual([]);
  expect(minutesWritten(counted, "2027-01-01")).toBe(0);
});
