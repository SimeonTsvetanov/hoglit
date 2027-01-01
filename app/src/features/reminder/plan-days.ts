// On which days the phone reminds the reader, worked out ahead: while the app is closed nobody can. Every day of the first week, then
// once a week, and after four weeks no more: whoever does not want to read now is left in peace.
import type { ReminderChoice } from "@app/core/companion";
import { numberOfDay, writeDay } from "@app/core/metrics";

/** What a reminder is about. */
export type Occasion =
  /** Some minutes of today are read, and the goal is near. */
  "almost" | "daily" | "weekly" | "last";

/** One reminder before it has words. */
export interface PlannedDay {
  /** YYYY-MM-DD */
  readonly day: string;
  /** `"2027-01-02T20:00"`, on the clock of the reader. */
  readonly at: string;
  readonly occasion: Occasion;
}

/** What the plan depends on. */
export interface ReaderNow {
  /** YYYY-MM-DD */
  readonly today: string;
  /** The minute of the day that it is now. */
  readonly minute: number;
  /** The whole active minutes of today. */
  readonly minutesRead: number;
  /** The goal of a day in minutes. */
  readonly goal: number;
}

/** So many days from now there is one each day, today among them. */
const DAYS_IN_A_ROW = 7;
/** And after so many days one more each. */
const LATER: ReadonlyMap<number, Occasion> = new Map([
  [13, "weekly"],
  [20, "weekly"],
  [27, "last"],
]);

/** Lists the reminders from now on, as they come when nobody opens the app again. None when the reader wants none. */
export function planDays({ isOn, minute }: ReminderChoice, now: ReaderNow): readonly PlannedDay[] {
  if (!isOn) return [];
  const isDoneForToday = now.minutesRead >= now.goal || now.minute >= minute;
  const first = numberOfDay(now.today);
  const plan = (ahead: number, occasion: Occasion): PlannedDay => {
    const day = writeDay(first + ahead);
    return { day, at: `${day}T${writeTime(minute)}`, occasion };
  };
  const firstWeek = Array.from({ length: DAYS_IN_A_ROW }, (_, ahead) =>
    plan(ahead, ahead === 0 && now.minutesRead > 0 ? "almost" : "daily"),
  );
  const later = [...LATER].map(([ahead, occasion]) => plan(ahead, occasion));
  return [...firstWeek.slice(isDoneForToday ? 1 : 0), ...later];
}

/** Writes a minute of the day for Kotlin: "08:05". */
function writeTime(minute: number): string {
  const [hours, minutes] = [Math.floor(minute / 60), minute % 60];
  return [hours, minutes].map((part) => String(part).padStart(2, "0")).join(":");
}
