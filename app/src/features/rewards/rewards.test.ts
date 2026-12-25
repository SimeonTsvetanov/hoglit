import { readFor, recordsWith } from "@app/core/metrics/kit";
import { expect, it } from "vitest";
import { fillCabinet } from "./cabinet.ts";

it("knows which rewards are earned, which are new, and since when", () => {
  const records = recordsWith({ sessions: [readFor(35)] });
  const day = records.today;
  const fact = { what: "reward.earned", at: 0, day, timeZone: "Europe/Sofia", utcOffsetMinutes: 0 };
  const { rewards, unseen } = fillCabinet(
    { ...records, facts: [{ id: "a", version: 5, ...fact, details: { code: "day-30" } }] },
    new Map([
      ["day-1", true],
      ["day-30", false],
      ["from-a-newer-version", false],
    ]),
  );
  expect(rewards.filter(({ isEarned }) => isEarned)).toMatchObject([
    { reward: { code: "day-1" }, day: undefined },
    { reward: { code: "day-30" }, day },
  ]);
  expect(unseen).toEqual(["day-30"]);
});

it("offers three rewards that come next, never one that is earned", () => {
  const records = recordsWith({ sessions: [readFor(35)] });
  const { near } = fillCabinet(records, new Map([["day-1", true]]));
  expect(near).toHaveLength(3);
  expect(near.every(({ isEarned }) => !isEarned)).toBe(true);
});
