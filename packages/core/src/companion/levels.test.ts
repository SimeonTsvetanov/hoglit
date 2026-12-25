// The curve of the levels, compared number by number with its formula, and the stars after it.
import {
  daysOfLevels,
  growthOf,
  levelOf,
  NO_GROWTH,
  starsOf,
  unitsToLevel,
  wayToNext,
} from "@app/core/companion";
import { describe, expect, it } from "vitest";

/** The curve by which the levels began until 2026-12-25, in units. */
const oldUnitsForLevel = (level: number): number => Math.round(4 * (level - 1) ** 2.07);

/** The rule of S-052 in docs/SPEC.md, in tenths: three levels within the first step, and whole steps from there on. */
function tenthsForLevel(level: number): number {
  return [0, 30, 150][level - 1] ?? Math.floor(oldUnitsForLevel(level) / 30) * 300;
}
const levelAt = (tenths: number): number => levelOf({ tenths, days: 0 });
const starsAt = (tenths: number): number => starsOf({ tenths, days: 0 });

const LEVELS = Array.from({ length: 100 }, (_, i) => i + 1);

/** The level of somebody who has read as many minutes on each of so many days. */
function levelAfter(days: number, minutesADay: number): number {
  const sessions = Array.from({ length: days }, (_, i) => ({
    day: `2030, day ${String(i)}`,
    activeSeconds: minutesADay * 60,
  }));
  return levelOf(growthOf(sessions, NO_GROWTH));
}

describe("the 100 levels", () => {
  it("begin exactly where the rule says, and not a tenth earlier", () => {
    expect(LEVELS.map((level) => levelAt(tenthsForLevel(level)))).toEqual(LEVELS);
    const later = LEVELS.slice(1);
    expect(later.map((level) => levelAt(tenthsForLevel(level) - 1))).toEqual(LEVELS.slice(0, -1));
  });

  it("ask for no more than the old curve did, so nobody has lost one", () => {
    expect(LEVELS.filter((level) => tenthsForLevel(level) > oldUnitsForLevel(level) * 10)).toEqual(
      [],
    );
  });

  it("give the first three within the first day, after 2, 10 and 20 minutes", () => {
    expect(levelOf(NO_GROWTH)).toBe(1);
    expect([1, 2, 9, 10, 19, 20].map((minutes) => levelAfter(1, minutes))).toEqual([
      1, 2, 2, 3, 3, 4,
    ]);
  });

  it("end with level 100, however much is read", () => {
    expect(levelAt(tenthsForLevel(100) * 50)).toBe(100);
  });

  it.each([
    [10, 12, 20],
    [25, 95, 20],
    [45, 336, 20],
    [70, 853, 20],
    [100, 1_802, 20],
    [100, 1_802, 180],
    [10, 24, 10],
  ])("reach level %i on day %i with %i minutes a day", (level, day, minutesADay) => {
    expect(levelAfter(day - 1, minutesADay)).toBe(level - 1);
    expect(levelAfter(day, minutesADay)).toBe(level);
  });
});

describe("the stars after level 100", () => {
  const costOfStar = 37 * 300;

  it("are 0 until the first one is earned", () => {
    expect(starsOf(NO_GROWTH)).toBe(0);
    expect(starsAt(tenthsForLevel(100))).toBe(0);
  });

  it("come one after the other, each after 37 steps", () => {
    for (const stars of [1, 2, 3, 1_000]) {
      const needed = tenthsForLevel(100) + stars * costOfStar;
      expect(starsAt(needed - 1)).toBe(stars - 1);
      expect(starsAt(needed)).toBe(stars);
    }
  });
});

describe("the way to the next level", () => {
  const wayAt = (tenths: number) => wayToNext({ tenths, days: 1 });

  it("says how many units are left, and how much of the way is done", () => {
    expect(wayToNext(NO_GROWTH)).toEqual({ unitsLeft: 3, share: 0, steps: 1 });
    expect(wayAt(15)).toEqual({ unitsLeft: 1.5, share: 0.5, steps: 1 });
    // Level 10 begins with 12 steps and level 11 with 15.
    expect(wayAt(13 * 300)).toEqual({ unitsLeft: 60, share: 1 / 3, steps: 3 });
  });

  it("leads from star to star after level 100", () => {
    const wholeWay = { unitsLeft: 1_110, share: 0, steps: 37 };
    expect(wayAt(tenthsForLevel(100))).toEqual(wholeWay);
    expect(wayAt(tenthsForLevel(100) + 11_100)).toEqual(wholeWay);
  });
});

describe("the way back and ahead", () => {
  const readOn = (day: string, minutes: number) => ({ day, activeSeconds: minutes * 60 });

  it("knows the day of each level, whatever the order of the sessions", () => {
    const sessions = [readOn("2027-02-03", 30), readOn("2027-02-01", 3), readOn("2027-02-02", 20)];
    expect([...daysOfLevels(sessions, NO_GROWTH)]).toEqual([
      [2, "2027-02-01"],
      [3, "2027-02-02"],
      [4, "2027-02-02"],
      [5, "2027-02-03"],
    ]);
  });

  it("has no day for what a deleted history had reached", () => {
    const earlier = { tenths: 400, days: 2 };
    expect([...daysOfLevels([readOn("2027-02-01", 5)], earlier).keys()]).toEqual([]);
    expect([...daysOfLevels([readOn("2027-02-01", 20)], earlier).keys()]).toEqual([5]);
  });

  it("says how much is missing for any level, and nothing for one that was reached", () => {
    const growth = { tenths: 403, days: 2 };
    expect(unitsToLevel(4, growth)).toBe(0);
    expect(unitsToLevel(5, growth)).toBe(19.7);
    expect(unitsToLevel(100, growth)).toBe(54_019.7);
  });
});
