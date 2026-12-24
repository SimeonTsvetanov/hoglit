// The curve of the levels, compared number by number with its formula, and the stars after it.
import { growthOf, levelOf, NO_GROWTH, starsOf, wayToNext } from "@app/core/companion";
import { describe, expect, it } from "vitest";

/** The formula of S-052 in docs/SPEC.md. */
function unitsForLevel(level: number): number {
  return Math.round(4 * (level - 1) ** 2.07);
}

const tenthsForLevel = (level: number): number => unitsForLevel(level) * 10;
const levelAt = (tenths: number): number => levelOf({ tenths, days: 0 });
const starsAt = (tenths: number): number => starsOf({ tenths, days: 0 });

const LEVELS = Array.from({ length: 100 }, (_, i) => i + 1);

/** The level of somebody who has read as many minutes on each of so many days. */
function levelAfter(days: number, minutesADay: number): number {
  const sessions = Array.from({ length: days }, (_, i) => ({
    day: `day ${String(i)}`,
    activeSeconds: minutesADay * 60,
  }));
  return levelOf(growthOf(sessions, NO_GROWTH));
}

describe("the 100 levels", () => {
  it("begin exactly with the units of the formula, and not a tenth earlier", () => {
    expect(LEVELS.map((level) => levelAt(tenthsForLevel(level)))).toEqual(LEVELS);
    const later = LEVELS.slice(1);
    expect(later.map((level) => levelAt(tenthsForLevel(level) - 1))).toEqual(LEVELS.slice(0, -1));
  });

  it("begin with level 1 before anything was read, and level 2 after 4 units", () => {
    expect(levelOf(NO_GROWTH)).toBe(1);
    expect(levelAt(39)).toBe(1);
    expect(levelAt(40)).toBe(2);
  });

  it("end with level 100, however much is read", () => {
    expect(levelAt(tenthsForLevel(100) * 50)).toBe(100);
  });

  // The days are those of the tables in the growth report, §3 (L10): on this day the level is reached, not the day before.
  it.each([
    [10, 13, 30],
    [25, 96, 30],
    [45, 337, 30],
    [70, 854, 30],
    [100, 1_803, 30],
    [100, 694, 180],
  ])("reach level %i on day %i with %i minutes a day", (level, day, minutesADay) => {
    expect(levelAfter(day - 1, minutesADay)).toBe(level - 1);
    expect(levelAfter(day, minutesADay)).toBe(level);
  });
});

describe("the stars after level 100", () => {
  const costOfLastLevel = tenthsForLevel(100) - tenthsForLevel(99);

  it("are 0 until the first one is earned", () => {
    expect(starsOf(NO_GROWTH)).toBe(0);
    expect(starsAt(tenthsForLevel(100))).toBe(0);
  });

  it("come one after the other, each for as much as the last level", () => {
    for (const stars of [1, 2, 3, 1_000]) {
      const needed = tenthsForLevel(100) + stars * costOfLastLevel;
      expect(starsAt(needed - 1)).toBe(stars - 1);
      expect(starsAt(needed)).toBe(stars);
    }
  });
});

describe("the way to the next level", () => {
  const wayAt = (tenths: number) => wayToNext({ tenths, days: 1 });

  it("says how many units are left, and how much of the way is done", () => {
    expect(wayToNext(NO_GROWTH)).toEqual({ unitsLeft: 4, share: 0 });
    expect(wayAt(3)).toEqual({ unitsLeft: 3.7, share: 0.075 });
    expect(wayAt(40)).toEqual({ unitsLeft: 13, share: 0 });
  });

  it("leads from star to star after level 100", () => {
    expect(wayAt(tenthsForLevel(100))).toEqual({ unitsLeft: 1_125, share: 0 });
    expect(wayAt(tenthsForLevel(100) + 11_250)).toEqual({ unitsLeft: 1_125, share: 0 });
  });
});
