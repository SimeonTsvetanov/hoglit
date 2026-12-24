// What a day of reading earns, and what stays of a history that is deleted.
import { growthOf, minutesToEarn, NO_GROWTH, unitsOf } from "@app/core/companion";
import type { Locator } from "@app/core/contracts";
import { endSession, type Moment, startSession } from "@app/core/sessions";
import { describe, expect, it } from "vitest";

const MINUTE = 60;
const TODAY = "2026-12-23";
const TOMORROW = "2026-12-24";

/** The units of one day. */
function unitsAfter(minutes: number): number {
  return unitsOf(growthOf([{ day: TODAY, activeSeconds: minutes * MINUTE }], NO_GROWTH));
}

describe("a day of reading", () => {
  it.each([
    [0, 0],
    [1, 1],
    [30, 30],
    [31, 30.5],
    [90, 60],
    [91, 60.2],
    [180, 78],
    [240, 78],
  ])("of %i active minutes gives %d units", (minutes, units) => {
    expect(unitsAfter(minutes)).toBe(units);
  });

  it("counts whole minutes, and adds up its sessions before it cuts off the rest", () => {
    const half = { day: TODAY, activeSeconds: 30 };
    expect(growthOf([{ day: TODAY, activeSeconds: 59 }], NO_GROWTH)).toEqual(NO_GROWTH);
    expect(growthOf([half, half], NO_GROWTH)).toEqual({ tenths: 10, days: 1 });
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
    // 2026-12-23, 23:58 in Sofia.
    const opened: Moment = {
      at: 1_798_063_080_000,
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
    expect(growthOf(sessions, NO_GROWTH)).toEqual({ tenths: 50, days: 2 });
  });
});

describe("earlier growth", () => {
  it("is what the result is added to, the units and the days", () => {
    const session = { day: TODAY, activeSeconds: 31 * MINUTE };
    expect(growthOf([session], { tenths: 1_385, days: 9 })).toEqual({ tenths: 1_690, days: 10 });
  });

  it("begins the day of the deletion again, because no day is stored with it", () => {
    const half = { day: TODAY, activeSeconds: 30 * MINUTE };
    expect(growthOf([half, half], NO_GROWTH)).toEqual({ tenths: 450, days: 1 });
    expect(growthOf([half], growthOf([half], NO_GROWTH))).toEqual({ tenths: 600, days: 2 });
  });
});

describe("the minutes that earn something today", () => {
  it.each([
    [10, 0, 10],
    [10, 25, 15],
    [0.5, 30, 1],
    [18, 90, 90],
    [18, 91, undefined],
    [1, 200, undefined],
  ])("%d units after %i minutes: %s", (units, minutesToday, minutes) => {
    expect(minutesToEarn(units, minutesToday)).toBe(minutes);
  });
});
