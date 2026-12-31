// Reading at a certain time of the day, by the clock that the reader had then.
import type { Session, Stored } from "../contracts/index.ts";
import { knowsHour } from "../sessions/index.ts";

/** From which hour on, and before which. The night goes on after midnight. */
const HOURS = {
  early: { from: 4, to: 8 },
  noon: { from: 12, to: 14 },
  late: { from: 22, to: 2 },
} as const;
/** One time of the day that has rewards. */
export type TimeOfDay = keyof typeof HOURS;

/** Less is a look into the book. */
const LEAST_SECONDS = 5 * 60;

/** Counts the days on which somebody began to read at this time and stayed for a while. */
export function daysAt(sessions: readonly Stored<Session>[], time: TimeOfDay): number {
  const { from, to } = HOURS[time];
  const isInside = (session: Session): boolean => {
    const hour = hourOf(session);
    return from < to ? hour >= from && hour < to : hour >= from || hour < to;
  };
  const chosen = sessions.filter(
    (session) => session.activeSeconds >= LEAST_SECONDS && knowsHour(session) && isInside(session),
  );
  return new Set(chosen.map(({ day }) => day)).size;
}

function hourOf({ startedAt, utcOffsetMinutes }: Session): number {
  const hours = Math.floor((startedAt / 60_000 + utcOffsetMinutes) / 60);
  return ((hours % 24) + 24) % 24;
}
