// How far it is to the next level, and in which words.
import type { ReadingRecords } from "@app/core/metrics";
import { describe, expect, it } from "vitest";
import { growthNow } from "./next-step.ts";
import { recordsOf } from "./test/made-up-reading.ts";

const next = (records: ReadingRecords) => growthNow(records).next;

describe("the way to the next level", () => {
  it("begins at level 1, four minutes before level 2", () => {
    expect(growthNow(recordsOf([]))).toEqual({
      level: 1,
      stars: 0,
      share: 0,
      next: { level: 2, missing: { minutes: 4 } },
    });
  });

  it("counts a minute of today for less once half an hour is read", () => {
    // 32 units after 34 minutes: 7 are missing for level 4, and a minute gives half a unit.
    expect(next(recordsOf([{ minutes: 34 }]))).toEqual({ level: 4, missing: { minutes: 14 } });
  });

  it("speaks of days when more than two hours are missing", () => {
    const days = Array.from({ length: 13 }, (_, i) => ({ minutes: 30, daysAgo: i + 1 }));
    // 390 units, level 10, and level 11 begins with 470.
    expect(next(recordsOf(days))).toEqual({ level: 11, missing: { days: 3 } });
  });

  it("goes on with stars after level 100", () => {
    const records = { ...recordsOf([]), earlierGrowth: { tenths: 552_050, days: 2_000 } };
    expect(growthNow(records)).toEqual({
      level: 100,
      stars: 1,
      share: expect.closeTo(0.0009, 4) as number,
      next: { level: undefined, missing: { days: 38 } },
    });
  });
});
