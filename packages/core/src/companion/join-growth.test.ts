// How the sums of deleted histories join. Whatever is restored, and however often, no reading counts twice and none is lost.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { joinGrowth } from "./join-growth.ts";
import type { EarlierGrowth } from "./records.ts";
import { type ActiveTime, type Growth, growthOf, NO_GROWTH } from "./units.ts";

type NamedTime = ActiveTime & { readonly id: string };

/** One hour of reading on a day of its own. */
const session = (number: number): NamedTime => ({
  id: `s${String(number)}`,
  day: `2027-01-0${String(number + 1)}`,
  activeSeconds: 3_600,
});

const sumOf = (sessions: readonly NamedTime[]): EarlierGrowth => ({
  ...growthOf(sessions, NO_GROWTH),
  counted: sessions.map(({ id }) => id),
});

/** All growth of a device: its sum, and the sessions beside it. */
const totalOf = (sum: EarlierGrowth, sessions: readonly NamedTime[]): Growth =>
  growthOf(sessions, sum);

const ALL = Array.from({ length: 8 }, (_, at) => session(at));

describe("joining two sums of growth", () => {
  it("counts a session once that is there again after its deletion", () => {
    const joined = joinGrowth({ here: sumOf(ALL), coming: NO_GROWTH, sessions: ALL.slice(0, 3) });
    expect(joined).toEqual(sumOf(ALL.slice(3)));
    expect(totalOf(joined, ALL.slice(0, 3))).toEqual(growthOf(ALL, NO_GROWTH));
  });

  it("adds up what two devices have deleted, each its own", () => {
    const [one, other] = [ALL.slice(0, 3), ALL.slice(3)];
    const joined = joinGrowth({ here: sumOf(one), coming: sumOf(other), sessions: [] });
    expect(joined).toEqual(sumOf(ALL));
  });

  it("keeps the larger one of two that have something in common", () => {
    const [less, more] = [sumOf(ALL.slice(0, 3)), sumOf(ALL)];
    expect(joinGrowth({ here: less, coming: more, sessions: [] })).toEqual(more);
    expect(joinGrowth({ here: more, coming: less, sessions: [] })).toEqual(more);
  });

  it("takes the larger one when a sum does not say what it stands for", () => {
    const old = { tenths: 9_000, days: 40 };
    const joined = joinGrowth({ here: old, coming: sumOf(ALL), sessions: [] });
    expect(joined).toMatchObject(old);
  });

  it("changes nothing the second time, whatever was deleted and where", async () => {
    const some = fc.subarray(ALL);
    await fc.assert(
      fc.property(some, some, some, (here, coming, there) => {
        const join = (sum: EarlierGrowth): EarlierGrowth =>
          joinGrowth({ here: sum, coming: sumOf(coming), sessions: there });
        const once = join(sumOf(here));
        expect(join(once)).toEqual(once);
        // Never less than what is beside it, and never more than all that was ever read.
        const total = totalOf(once, there);
        expect(total.days).toBeLessThanOrEqual(ALL.length);
        expect(total.days).toBeGreaterThanOrEqual(growthOf(there, NO_GROWTH).days);
      }),
    );
  });
});
