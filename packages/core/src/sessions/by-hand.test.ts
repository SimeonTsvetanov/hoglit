import { expect, it } from "vitest";
import { isBookNumber } from "./book-numbers.ts";
import { BY_HAND, isByHand } from "./by-hand.ts";
import { SESSION } from "./records.ts";
import { writeByHand } from "./write-by-hand.ts";

/** Half past midnight in Sofia, when UTC has the day before. */
const NOW = {
  at: 1_798_669_800_000,
  timeZone: "Europe/Sofia",
  utcOffsetMinutes: 120,
};
const AROUND = { id: "one", now: NOW, appVersion: "0.73" };

it("makes a session that can be stored, on the day of the reader or on the one before", () => {
  const today = writeByHand({ minutes: 45, mode: "listen", daysAgo: 0 }, AROUND);
  const yesterday = writeByHand({ minutes: 5, mode: "read", daysAgo: 1 }, AROUND);
  expect(SESSION.check({ id: today.id, version: SESSION.version, ...today.fields }).ok).toBe(true);
  expect(today.fields).toMatchObject({ day: "2026-12-31", activeSeconds: 2700, mode: "listen" });
  expect(yesterday.fields).toMatchObject({ day: "2026-12-30", activeSeconds: 300 });
});

it("is known again on every device, and the server takes its name as that of a book", () => {
  expect(isBookNumber(BY_HAND)).toBe(true);
  expect(isByHand({ editionId: BY_HAND })).toBe(true);
  expect(isByHand({ editionId: "n-00000000-0000-4000-8000-000000000001" })).toBe(false);
});
