// What a day of reading earns, and what stays of a history that is deleted.
import {
  daysToEarn,
  growthOf,
  minutesToEarn,
  NO_GROWTH,
  stepsOf,
  unitsOf,
} from "@app/core/companion";
import type { Locator } from "@app/core/contracts";
import { endSession, type Moment, startSession } from "@app/core/sessions";
import { describe, expect, it } from "vitest";

const MINUTE = 60;
const TODAY = "2027-01-05";
const TOMORROW = "2027-01-06";
/** The last day of the old rule, by which a day could earn up to 78 units. */
const OLD_DAY = "2026-12-25";

/** The units of one day. */
function unitsAfter(minutes: number, day = TODAY): number {
  return unitsOf(growthOf([{ day, activeSeconds: minutes * MINUTE }], NO_GROWTH));
}

describe("a day of reading", () => {
  it.each([
    [0, 0],
    [1, 1.5],
    [10, 15],
    [19, 28.5],
    [20, 30],
    [21, 30],
    [240, 30],
  ])("of %i active minutes gives %d units", (minutes, units) => {
    expect(unitsAfter(minutes)).toBe(units);
  });

  it("is a step with twenty minutes, and shorter days are added up", () => {
    const days = (minutes: readonly number[]) =>
      minutes.map((many, i) => ({
        day: `2027-02-0${String(i + 1)}`,
        activeSeconds: many * MINUTE,
      }));
    expect(stepsOf(growthOf(days([20, 180, 19]), NO_GROWTH))).toBe(2);
    expect(stepsOf(growthOf(days([5, 8, 6]), NO_GROWTH))).toBe(0);
    expect(stepsOf(growthOf(days([5, 8, 7, 20]), NO_GROWTH))).toBe(2);
  });

  it.each([
    [2, 3],
    [20, 30],
    [31, 30.5],
    [90, 60],
    [91, 60.2],
    [240, 78],
  ])("of %i minutes before the rule changed keeps the %d units that it gave", (minutes, units) => {
    expect(unitsAfter(minutes, OLD_DAY)).toBe(units);
  });

  it("counts whole minutes, and adds up its sessions before it cuts off the rest", () => {
    const half = { day: TODAY, activeSeconds: 30 };
    expect(growthOf([{ day: TODAY, activeSeconds: 59 }], NO_GROWTH)).toEqual(NO_GROWTH);
    expect(growthOf([half, half], NO_GROWTH)).toEqual({ tenths: 15, days: 1 });
    expect(growthOf([half, { ...half, day: TOMORROW }], NO_GROWTH)).toEqual(NO_GROWTH);
  });

  it("is the one that core.sessions has stored: five minutes over midnight are two days with a book", () => {
    const place: Locator = {
      chapter: 0,
      charactersBefore: 0,
      countingRule: 1,
      around: { before: "", after: "" },
      progress: 0,
    };
    // 2027-01-05, 23:58 in Sofia.
    const opened: Moment = {
      at: 1_799_186_280_000,
      timeZone: "Europe/Sofia",
      utcOffsetMinutes: 120,
    };
    const closed: Moment = { ...opened, at: opened.at + 5 * 60_000 };
    const start = { id: "before midnight", editionId: "e1", from: place, appVersion: "0.1.0" };
    const stored = endSession(startSession(start, opened), {
      now: closed,
      makeId: () => "after midnight",
    });

    const sessions = stored.map(({ fields }) => fields);
    expect(growthOf(sessions, NO_GROWTH)).toEqual({ tenths: 75, days: 2 });
  });
});

describe("earlier growth", () => {
  it("is what the result is added to, the units and the days", () => {
    const session = { day: TODAY, activeSeconds: 19 * MINUTE };
    expect(growthOf([session], { tenths: 1_385, days: 9 })).toEqual({ tenths: 1_670, days: 10 });
  });

  it("begins the day of the deletion again, because no day is stored with it", () => {
    const half = { day: TODAY, activeSeconds: 12 * MINUTE };
    expect(growthOf([half, half], NO_GROWTH)).toEqual({ tenths: 300, days: 1 });
    expect(growthOf([half], growthOf([half], NO_GROWTH))).toEqual({ tenths: 360, days: 2 });
  });
});

describe("the reading that is still missing", () => {
  it.each([
    [15, 0, 10],
    [15, 10, 10],
    [15, 11, undefined],
    [0.5, 19, 1],
    [30, 0, 20],
    [31, 0, undefined],
    [1, 200, undefined],
  ])("%d units after %i minutes of today: %s minutes", (units, minutesToday, minutes) => {
    expect(minutesToEarn(units, minutesToday)).toBe(minutes);
  });

  it("is one day for each step that is not whole yet", () => {
    expect([1, 30, 31, 90].map(daysToEarn)).toEqual([1, 1, 2, 3]);
  });
});
