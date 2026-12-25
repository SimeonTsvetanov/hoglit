// What the growth trail says about each level.
import { expect, it } from "vitest";
import { recordsOf } from "../test/made-up-reading.ts";
import { listSteps } from "./trail-steps.ts";

const twoDays = listSteps(recordsOf([{ minutes: 30, daysAgo: 1 }, { minutes: 4 }]));
const at = (level: number) => twoDays.find((step) => step.level === level);

it("leads from level 100 down to level 1, with six ages", () => {
  expect(twoDays).toHaveLength(100);
  expect(twoDays[0]?.level).toBe(100);
  expect(twoDays.filter(({ begins }) => begins !== undefined)).toHaveLength(6);
});

it("knows the day of a level that was reached, where the hedgehog is, and how far the next one is", () => {
  expect(at(2)?.way).toEqual({ is: "behind", day: "2026-12-22" });
  const here = twoDays.filter(({ way }) => way.is === "here");
  expect(here).toHaveLength(1);
  const next = at((here[0]?.level ?? 0) + 1);
  expect(next?.way).toHaveProperty("missing.minutes");
  expect(at(100)?.way).toHaveProperty("missing.days");
  expect(at(60)?.way).toEqual({ is: "ahead", missing: undefined });
});

it("has no day for a level whose history was deleted", () => {
  const records = { ...recordsOf([]), earlierGrowth: { tenths: 4_700, days: 20 } };
  const steps = listSteps(records);
  expect(steps.find(({ level }) => level === 11)?.way).toEqual({ is: "here" });
  expect(steps.find(({ level }) => level === 10)?.way).toEqual({ is: "behind", day: undefined });
});

it("names the gift of every level so far and of the next five, and keeps the others a surprise", () => {
  const here = twoDays.find(({ way }) => way.is === "here")?.level ?? 0;
  expect(at(1)?.gift).toBeUndefined();
  expect(at(2)?.gift).toBe("boat-picture");
  expect(at(here + 5)?.gift).toBeDefined();
  expect(at(here + 6)?.gift).toBeUndefined();
});
