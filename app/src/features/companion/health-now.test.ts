// How well the hedgehog is, from days that were read or not.
import { describe, expect, it } from "vitest";
import { healthNow } from "./health-now.ts";
import { recordsOf } from "./test/made-up-reading.ts";

describe("the health of the hedgehog", () => {
  it("is full for a new reader, who has done nothing wrong yet", () => {
    expect(healthNow(recordsOf([]))).toEqual({ health: 100, feeling: "lively", minutesMissing: 0 });
  });

  it.each([
    { daysAgo: 1, health: 100, feeling: "lively", minutesMissing: 0 },
    { daysAgo: 3, health: 70, feeling: "fine", minutesMissing: 8 },
    { daysAgo: 5, health: 40, feeling: "hungry", minutesMissing: 15 },
    { daysAgo: 30, health: 20, feeling: "asleep", minutesMissing: 20 },
  ])("is $health when the last book was $daysAgo days ago", ({ daysAgo, ...expected }) => {
    expect(healthNow(recordsOf([{ minutes: 30, daysAgo }]))).toEqual(expected);
  });

  it("rises with the minutes of today, and adds up two sittings", () => {
    const records = recordsOf([{ minutes: 30, daysAgo: 30 }, { minutes: 5 }, { minutes: 5 }]);
    expect(healthNow(records).health).toBe(60);
  });
});
