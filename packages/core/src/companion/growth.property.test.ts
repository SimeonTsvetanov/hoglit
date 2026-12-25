// What holds for every reader, whatever he reads and when. fast-check makes the sessions up.
// When one fails, the message holds a seed and a path: `fc.assert(property, { seed, path, endOnFailure: true })` runs it
// again. Copy the sessions it ends with into units.test.ts.
import { type ActiveTime, type Growth, growthOf, levelOf, starsOf } from "@app/core/companion";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

/** A few days only, so that several sessions meet on one: two of the old rule and two of the new one. */
const DAYS = ["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"];

/** Sessions of some seconds up to three hours. */
const anySessionsOn = (days: readonly string[]): fc.Arbitrary<ActiveTime[]> =>
  fc.array(fc.record({ day: fc.constantFrom(...days), activeSeconds: fc.nat(3 * 60 * 60) }));

const anySessions = anySessionsOn(DAYS);

/** What a deleted history has left: from nothing to far beyond level 100. */
const anyEarlier: fc.Arbitrary<Growth> = fc.record({
  tenths: fc.nat(1_000_000),
  days: fc.nat(5_000),
});

/** What a reader sees of the growth. */
const shown = (growth: Growth) => ({ level: levelOf(growth), stars: starsOf(growth) });

function expectNoLess(now: Growth, before: Growth): void {
  expect(now.tenths).toBeGreaterThanOrEqual(before.tenths);
  expect(now.days).toBeGreaterThanOrEqual(before.days);
  expect(shown(now).level).toBeGreaterThanOrEqual(shown(before).level);
  expect(shown(now).stars).toBeGreaterThanOrEqual(shown(before).stars);
}

describe("the growth of any reader", () => {
  it("is the same in whatever order the sessions come", async () => {
    const sessionsTwice = anySessions.chain((sessions) =>
      fc.tuple(
        fc.constant(sessions),
        fc.shuffledSubarray(sessions, { minLength: sessions.length }),
      ),
    );
    await fc.assert(
      fc.property(sessionsTwice, anyEarlier, ([sessions, shuffled], earlier) => {
        expect(growthOf(shuffled, earlier)).toEqual(growthOf(sessions, earlier));
      }),
    );
  });

  it("never falls when sessions are added, and neither do the level and the stars", async () => {
    await fc.assert(
      fc.property(anySessions, anySessions, anyEarlier, (sessions, added, earlier) => {
        const before = growthOf(sessions, earlier);
        expectNoLess(growthOf([...sessions, ...added], earlier), before);
      }),
    );
  });

  it("is a whole number of tenths, at most a step for each day", async () => {
    await fc.assert(
      fc.property(anySessionsOn(DAYS.slice(2)), anyEarlier, (sessions, earlier) => {
        const { tenths, days } = growthOf(sessions, earlier);
        expect(Number.isInteger(tenths)).toBe(true);
        expect(tenths - earlier.tenths).toBeLessThanOrEqual((days - earlier.days) * 300);
      }),
    );
  });
});

describe("a deleted history", () => {
  it("leaves the same growth, so the same level, and reading on only adds to it (AC-58)", async () => {
    await fc.assert(
      fc.property(anySessions, anySessions, anyEarlier, (deleted, later, earlier) => {
        const stays = growthOf(deleted, earlier);
        expect(growthOf([], stays)).toEqual(stays);
        expectNoLess(growthOf(later, stays), stays);
      }),
    );
  });

  it("changes nothing on the days that follow, however often it is deleted", async () => {
    const anyThreeParts = fc.tuple(
      anySessionsOn(DAYS.slice(0, 1)),
      anySessionsOn(DAYS.slice(1, 2)),
      anySessionsOn(DAYS.slice(2)),
    );
    await fc.assert(
      fc.property(anyThreeParts, anyEarlier, (parts, earlier) => {
        const deletedAfterEach = parts.reduce((stays, part) => growthOf(part, stays), earlier);
        expect(deletedAfterEach).toEqual(growthOf(parts.flat(), earlier));
      }),
    );
  });
});
