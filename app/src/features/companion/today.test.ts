// The day of the reader, from what was read today and before.
import { describe, expect, it } from "vitest";
import { recordsOf } from "./test/made-up-reading.ts";
import { todayOf } from "./today.ts";

describe("todayOf", () => {
  it("begins empty, and a new reader has a lively hedgehog", () => {
    expect(todayOf(recordsOf([]), 30)).toEqual({ minutes: 0, goal: 30, share: 0, mood: "lively" });
  });

  it("begins empty again on the day after a long evening", () => {
    const records = recordsOf([{ minutes: 200, daysAgo: 1 }]);
    expect(todayOf(records, 30)).toMatchObject({ minutes: 0, share: 0, mood: "lively" });
  });

  it("adds up two sittings, and is full and no fuller with the goal", () => {
    const half = recordsOf([{ minutes: 5 }, { minutes: 10 }]);
    expect(todayOf(half, 30)).toMatchObject({ minutes: 15, share: 0.5, mood: "lively" });
    expect(todayOf(half, 15)).toMatchObject({ share: 1, mood: "proud" });
    expect(todayOf(half, 10)).toMatchObject({ minutes: 15, share: 1 });
  });

  it.each([
    { daysAgo: 4, mood: "hungry" },
    { daysAgo: 30, mood: "asleep" },
  ])(
    "is $mood when the last book was $daysAgo days ago, and awake with the first minute",
    (one) => {
      const before = { minutes: 30, daysAgo: one.daysAgo };
      expect(todayOf(recordsOf([before]), 30).mood).toBe(one.mood);
      expect(todayOf(recordsOf([before, { minutes: 1 }]), 30).mood).toBe("lively");
    },
  );

  it("counts no day that is still to come", () => {
    const records = recordsOf([{ minutes: 30, daysAgo: -2 }]);
    expect(todayOf(records, 30)).toMatchObject({ minutes: 0, mood: "lively" });
  });
});
