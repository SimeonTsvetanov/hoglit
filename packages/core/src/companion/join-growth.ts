// How the sums of deleted histories join. "Delete my reading history" leaves one sum, and a backup made before it still has the
// sessions. Restored as they are they would count twice: once by themselves and once in the sum.
import type { EarlierGrowth } from "./records.ts";
import { type ActiveTime, type Growth, growthOf, NO_GROWTH } from "./units.ts";

/** The part of a stored session that joining needs. */
type NamedTime = ActiveTime & { readonly id: string };

/** What two sums and the sessions beside them are joined to. */
export interface GrowthToJoin {
  /** The sum on this device. */
  readonly here: EarlierGrowth;
  /** The sum in the backup. */
  readonly coming: EarlierGrowth;
  /** All sessions that are on the device after the restoration. */
  readonly sessions: readonly NamedTime[];
}

/**
 * Joins two sums of growth to one that holds only what no session tells any more.
 *
 * @remarks
 * A sum names the sessions that it stands for. Whichever of them is there again leaves the sum, because it is counted by itself. Then
 * two sums of the same sessions are one sum, and two of different sessions add up.
 *
 * It can be too small or too large by a part of a day when a deletion has divided that day, as `growthOf` says of every deletion. A
 * sum from before version 0.21 names no sessions. Nobody can tell what it has in common with another one, so the larger one counts.
 *
 * Restoring the same backup again changes nothing.
 */
export function joinGrowth({ here, coming, sessions }: GrowthToJoin): NamedGrowth {
  const byId = new Map(sessions.map((session) => [session.id, session]));
  const [ours, theirs] = [withoutReturned(here, byId), withoutReturned(coming, byId)];
  const all = [...new Set([...ours.counted, ...theirs.counted])];
  if (ours.counted.length > 0 && theirs.counted.length > 0) {
    if (all.length === ours.counted.length) return ours;
    if (all.length === theirs.counted.length) return theirs;
    // They have nothing in common.
    if (all.length === ours.counted.length + theirs.counted.length) {
      return { ...addUp(ours, theirs), counted: all };
    }
  }
  // Those that have something in common: too little can be read again, and what counts twice cannot be taken back.
  return {
    tenths: Math.max(ours.tenths, theirs.tenths),
    days: Math.max(ours.days, theirs.days),
    counted: all,
  };
}

/** A sum whose sessions are named, or an empty list of them. */
type NamedGrowth = Growth & { readonly counted: readonly string[] };

const addUp = (one: Growth, other: Growth): Growth => ({
  tenths: one.tenths + other.tenths,
  days: one.days + other.days,
});

/** Takes out of a sum what the sessions have earned that are there again. */
function withoutReturned(sum: EarlierGrowth, byId: ReadonlyMap<string, NamedTime>): NamedGrowth {
  const { tenths, days, counted = [] } = sum;
  const returned = counted.flatMap((id) => byId.get(id) ?? []);
  const earned = growthOf(returned, NO_GROWTH);
  return {
    tenths: Math.max(tenths - earned.tenths, 0),
    days: Math.max(days - earned.days, 0),
    counted: counted.filter((id) => !byId.has(id)),
  };
}
