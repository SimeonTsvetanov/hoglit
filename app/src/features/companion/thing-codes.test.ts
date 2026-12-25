import { GIFTS } from "@app/core/companion";
import { REWARDS } from "@app/core/rewards";
import { expect, it } from "vitest";
import { isMedal, medalOf, medalsOf, rewardIn } from "./thing-codes.ts";

it("never gives a gift and a reward the same code", () => {
  const codes = [...GIFTS.map(({ code }) => code), ...REWARDS.map(({ code }) => medalOf(code))];
  expect(new Set(codes).size).toBe(codes.length);
  expect(GIFTS.filter(({ code }) => isMedal(code))).toEqual([]);
});

it("finds the way back from a thing to its reward", () => {
  expect(rewardIn(medalOf("day-1"))).toBe("day-1");
  expect(rewardIn("mug")).toBeUndefined();
});

it("lists what was earned in the order of the cabinet, without what only a newer version knows", () => {
  expect(medalsOf(new Set(["books-1", "from-a-newer-version", "day-1"]))).toEqual([
    "reward-day-1",
    "reward-books-1",
  ]);
});
