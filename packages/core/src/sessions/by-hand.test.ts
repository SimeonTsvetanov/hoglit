import { expect, it } from "vitest";
import { isBookNumber } from "./book-numbers.ts";
import { BY_HAND, isByHand, knowsHour } from "./by-hand.ts";
import { SESSION } from "./records.ts";
import { writeByHand } from "./write-by-hand.ts";

/** Half past midnight in Sofia, when UTC has the day before. */
const NOW = {
  at: 1_798_669_800_000,
  timeZone: "Europe/Sofia",
  utcOffsetMinutes: 120,
};
const AROUND = { id: "one", appVersion: "0.80" };

it("makes a session that can be stored, on the day on which it began for the reader", () => {
  const today = writeByHand({ minutes: 45, mode: "listen", start: NOW }, AROUND);
  const before = { ...NOW, at: NOW.at - 60 * 60_000 };
  const yesterday = writeByHand({ minutes: 60, mode: "read", start: before }, AROUND);
  expect(SESSION.check({ id: today.id, version: SESSION.version, ...today.fields }).ok).toBe(true);
  expect(today.fields).toMatchObject({ day: "2026-12-31", activeSeconds: 2700, mode: "listen" });
  expect(yesterday.fields).toMatchObject({ day: "2026-12-30", activeSeconds: 3600 });
});

it("is known again on every device, and the server takes its name as that of a book", () => {
  expect(isBookNumber(BY_HAND)).toBe(true);
  expect(isByHand({ editionId: BY_HAND })).toBe(true);
  expect(isByHand({ editionId: "n-00000000-0000-4000-8000-000000000001" })).toBe(false);
});

it("knows its hour, unless it was written down before anybody was asked for it", () => {
  const { fields } = writeByHand({ minutes: 45, mode: "read", start: NOW }, AROUND);
  expect(knowsHour(fields)).toBe(true);
  expect(knowsHour({ ...fields, endedAt: fields.startedAt })).toBe(false);
  expect(knowsHour({ editionId: "alice", startedAt: 1, endedAt: 1 })).toBe(true);
});
