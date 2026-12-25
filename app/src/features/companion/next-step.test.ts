// How far it is to the next level, and in which words.
import type { ReadingRecords } from "@app/core/metrics";
import { describe, expect, it } from "vitest";
import { growthNow } from "./next-step.ts";
import { NEW_YEAR, recordsOf } from "./test/made-up-reading.ts";

const next = (records: ReadingRecords) => growthNow(records).next;

describe("the way to the next level", () => {
  it("begins at level 1, two minutes before level 2", () => {
    expect(growthNow(recordsOf([]))).toEqual({
      level: 1,
      stars: 0,
      share: 0,
      steps: { all: 1, made: 0 },
      next: { level: 2, missing: { minutes: 2 } },
    });
  });

  it("speaks of minutes for as long as today can still bring it", () => {
    expect(next(recordsOf([{ minutes: 12 }], NEW_YEAR))).toEqual({
      level: 4,
      missing: { minutes: 8 },
    });
    expect(next(recordsOf([{ minutes: 60 }], NEW_YEAR))).toEqual({
      level: 5,
      missing: { days: 1 },
    });
  });

  it("counts the steps on the way, one for each day with twenty minutes", () => {
    const days = Array.from({ length: 13 }, (_, i) => ({ minutes: 20, daysAgo: i }));
    // Level 10 begins with 12 steps and level 11 with 15.
    expect(growthNow(recordsOf(days, NEW_YEAR))).toMatchObject({
      level: 10,
      steps: { all: 3, made: 1 },
      next: { level: 11, missing: { days: 2 } },
    });
  });

  it("goes on with stars after level 100", () => {
    const records = { ...recordsOf([]), earlierGrowth: { tenths: 552_000, days: 2_000 } };
    expect(growthNow(records)).toEqual({
      level: 100,
      stars: 1,
      share: expect.closeTo(1 / 37) as number,
      steps: { all: 37, made: 1 },
      next: { level: undefined, missing: { days: 36 } },
    });
  });
});
