// The day of the reader as the hedgehog shows it: how much of the goal is read, and how the hedgehog feels.
import { type Mood, moodOf } from "@app/core/companion";
import { numberOfDay, type ReadingRecords, secondsByDay } from "@app/core/metrics";

/** What there is to say about today. */
export interface Today {
  /** The whole active minutes of today. */
  readonly minutes: number;
  /** The goal in minutes. */
  readonly goal: number;
  /** How much of the goal is done, from 0 to 1. More than the goal is 1 too. */
  readonly share: number;
  readonly mood: Mood;
}

/** Works out the day. A history that was deleted leaves the hedgehog as lively as a new one: nothing is held against a reader. */
export function todayOf(records: ReadingRecords, goal: number): Today {
  const today = numberOfDay(records.today);
  // A clock that was set back can leave days that are still to come: they count for nothing.
  const read = [...secondsByDay(records)]
    .map(([day, seconds]) => ({ day: numberOfDay(day), minutes: Math.floor(seconds / 60) }))
    .filter(({ day, minutes }) => day <= today && minutes > 0);
  const last = read.reduce<number | undefined>(
    (latest, { day }) => Math.max(latest ?? day, day),
    undefined,
  );
  const minutes = read.find(({ day }) => day === today)?.minutes ?? 0;
  return {
    minutes,
    goal,
    share: Math.min(1, minutes / goal),
    mood: moodOf({
      minutesToday: minutes,
      goal,
      daysSinceBook: last === undefined ? undefined : today - last,
    }),
  };
}
