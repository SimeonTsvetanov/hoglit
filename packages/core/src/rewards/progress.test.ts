import { achievementsOf, earnedBy, nextRewards, progressOf } from "@app/core/rewards";
import * as fc from "fast-check";
import { expect, it } from "vitest";
import { anyRecords, readFor, recordsWith } from "@app/core/metrics/kit";

const reader = achievementsOf(
  recordsWith({ sessions: [readFor(29, { words: 5_000, wordSeconds: 29 * 60 })] }),
);

it("says how much is done, and never more than all of it", () => {
  const all = progressOf(reader);
  const progress = (code: string) => all.find(({ reward }) => reward.code === code);
  expect(progress("day-1")).toMatchObject({ done: 60, share: 1 });
  expect(progress("day-30")).toMatchObject({ done: 29 * 60, share: 29 / 30 });
});

it("offers the nearest ones, one of each kind, and no day of the calendar", () => {
  const next = nextRewards(reader, new Set(earnedBy(reader)), 3);
  expect(next.map(({ reward }) => reward.code)).toEqual(["day-30", "sit-45", "days-3"]);
  const last = nextRewards(reader, new Set(), 100);
  expect(new Set(last.map(({ reward }) => reward.counts)).size).toBe(last.length);
  expect(last.some(({ reward }) => reward.group === "specialDays")).toBe(false);
});

it("never takes a reward away while more is read", async () => {
  await fc.assert(
    fc.property(anyRecords, fc.nat(300), (records, minutes) => {
      const before = earnedBy(achievementsOf(records));
      const sessions = [...records.sessions, readFor(minutes, { id: "one more" })];
      expect(earnedBy(achievementsOf({ ...records, sessions }))).toEqual(
        expect.arrayContaining([...before]),
      );
    }),
  );
});
