// How often somebody sat down with a book, and for how long.
import type { Session, Stored } from "../../contracts/index.ts";
import { isByHand } from "../../sessions/index.ts";
import { defineMetric } from "../metric.ts";

/** Less than a minute is a look into a book and no session that anybody remembers. The same minute makes a day count. */
const LEAST_SECONDS = 60;

/** Returns the seconds of each session. The parts into which midnight has cut one count together. What was written down by hand is no
 * sitting: an evening and a morning may be in it. */
function lengthsOf(all: readonly Stored<Session>[]): readonly number[] {
  const sessions = all.filter((session) => !isByHand(session));
  const byId = new Map(sessions.map((session) => [session.id, session]));
  const lengths = new Map<string, number>();
  for (const session of sessions) {
    const first = firstPartOf(session, byId);
    lengths.set(first, (lengths.get(first) ?? 0) + session.activeSeconds);
  }
  return [...lengths.values()].filter((seconds) => seconds >= LEAST_SECONDS);
}

/** Goes back from part to part. One that is not among the records, as on the day before, still joins those after it. */
function firstPartOf(
  { id, continues }: Stored<Session>,
  byId: ReadonlyMap<string, Stored<Session>>,
): string {
  let first = id;
  let before = continues;
  const seen = new Set([id]);
  while (before !== undefined && !seen.has(before)) {
    first = before;
    seen.add(before); // because a damaged record could lead round in a circle
    before = byId.get(before)?.continues;
  }
  return first;
}

/** Sessions of at least a minute. */
export const sessionsCount = defineMetric({
  id: "sessions.count",
  unit: "sessions",
  calculate: ({ sessions }) => lengthsOf(sessions).length,
});

/** The longest session. */
export const sessionsLongest = defineMetric({
  id: "sessions.longest",
  unit: "seconds",
  calculate: ({ sessions }) =>
    lengthsOf(sessions).reduce((longest, seconds) => Math.max(longest, seconds), 0),
});

/** The average length of a session, in whole seconds. */
export const sessionsAverage = defineMetric({
  id: "sessions.average",
  unit: "seconds",
  calculate: ({ sessions }) => {
    const lengths = lengthsOf(sessions);
    if (lengths.length === 0) return 0;
    return Math.round(lengths.reduce((sum, seconds) => sum + seconds, 0) / lengths.length);
  },
});
