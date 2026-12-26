import * as fc from "fast-check";
import { expect, it } from "vitest";
import { feastsBetween } from "./due-feasts.ts";

it("celebrates the goal of the day once, and a level above the one before", () => {
  const before = { level: 3, hasGoal: false };
  expect(feastsBetween(before, before)).toEqual([]);
  expect(feastsBetween(before, { level: 3, hasGoal: true })).toEqual(["goal"]);
  expect(feastsBetween(before, { level: 4, hasGoal: false })).toEqual(["level"]);
  expect(feastsBetween(before, { level: 5, hasGoal: true })).toEqual(["goal", "level"]);
});

it("is silent when a new day begins, or when a history was deleted", async () => {
  await fc.assert(
    fc.property(fc.nat(100), fc.nat(100), fc.boolean(), (level, lost, hasGoal) => {
      const now = { level, hasGoal: false };
      expect(feastsBetween({ level: level + lost, hasGoal }, now)).toEqual([]);
    }),
  );
});
