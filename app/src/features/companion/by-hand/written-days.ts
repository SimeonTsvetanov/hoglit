// What was written down by hand for today and for yesterday. Only calculations.
import type { Session, Stored } from "@app/core/contracts";
import { isByHand } from "@app/core/sessions";

/** Returns the day before one. */
export function dayBefore(day: string): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, "YYYY-MM-DD".length);
}

/** Lists what was written down for these two days, the newest first. Older days are closed: nobody remembers them well. */
export function writtenLately(
  sessions: readonly Stored<Session>[],
  today: string,
): readonly Stored<Session>[] {
  const days = [today, dayBefore(today)];
  return sessions
    .filter((session) => isByHand(session) && days.includes(session.day))
    .toSorted((one, other) => other.startedAt - one.startedAt);
}

/** Returns how many minutes were written down for a day. */
export function minutesWritten(sessions: readonly Stored<Session>[], day: string): number {
  const ofDay = sessions.filter((session) => isByHand(session) && session.day === day);
  return ofDay.reduce((sum, { activeSeconds }) => sum + activeSeconds, 0) / 60;
}
