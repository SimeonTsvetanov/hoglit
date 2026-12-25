// What is true of the list as a whole. What each number counts: achievements.test.ts.
import { REWARD_GROUPS, REWARDS } from "@app/core/rewards";
import { expect, it } from "vitest";

it("has a hundred rewards, each with a code of its own", () => {
  expect(REWARDS).toHaveLength(100);
  expect(new Set(REWARDS.map(({ code }) => code)).size).toBe(100);
});

it("keeps every code that lies on the devices of readers", () => {
  // From the release on this text only grows. A code that disappears is a reward that somebody loses.
  expect(REWARDS.map(({ code }) => code).join(" ")).toMatchInlineSnapshot(
    `"day-1 day-30 day-60 day-120 day-180 day-300 sit-20 sit-45 sit-90 sit-150 days-3 days-7 days-14 days-30 days-50 days-75 days-100 days-150 days-200 days-300 days-365 days-500 days-730 days-1000 days-1500 days-2000 days-3000 days-5000 weeks-1 weeks-2 weeks-4 weeks-8 weeks-12 weeks-26 weeks-52 weeks-104 month-10 month-15 month-20 month-25 whole-1 whole-3 whole-6 whole-12 hours-5 hours-10 hours-25 hours-50 hours-100 hours-200 hours-300 hours-500 hours-750 hours-1000 hours-2000 hours-3000 books-1 books-2 books-3 books-5 books-7 books-10 books-15 books-20 books-30 books-50 books-75 books-100 books-200 books-365 listen-1 listen-5 listen-10 listen-25 listen-50 listen-100 listen-250 early-5 early-30 late-5 late-30 noon-10 weekends-4 weekends-26 new-year leap-day childrens-books book-day letters midsummer christmas years-1 years-2 years-3 years-5 years-10 authors-5 languages-2 both-ways four-seasons"`,
  );
});

it("counts the same thing always up to a higher goal", () => {
  for (const [counts, rewards] of Map.groupBy(REWARDS, (reward) => reward.counts)) {
    const goals = rewards.map(({ goal }) => goal);
    expect(goals, counts).toEqual([...new Set(goals)].toSorted((a, b) => a - b));
  }
});

it("has something in every group, and keeps the groups together", () => {
  const groups = REWARDS.map(({ group }) => group);
  expect(groups.filter((group, at) => group !== groups[at - 1])).toEqual([...REWARD_GROUPS]);
});

it("asks nobody to read longer than five hours a day", () => {
  const ofOneDay = REWARDS.filter(({ group }) => group === "oneDay" || group === "oneSitting");
  expect(Math.max(...ofOneDay.map(({ goal }) => goal))).toBe(5 * 3_600);
});
