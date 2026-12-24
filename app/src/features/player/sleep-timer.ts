// The sleep timer: when the sound stops, and how it fades before that. It only calculates.

/** The minutes that can be chosen. */
export const SLEEP_MINUTES = [5, 15, 30, 45] as const;

/** The sound gets quieter for so long before it stops. */
const FADE_SECONDS = 10;

/** What was chosen: so many minutes of sound, or the end of the chapter. */
export type SleepTimer =
  | {
      readonly until: "time";
      /** The minutes that were chosen. */
      readonly minutes: number;
      /** What is left of them, in seconds on the clock. It stands still while nothing plays. */
      readonly secondsLeft: number;
    }
  | { readonly until: "chapterEnd" };

/** Begins the timer with so many minutes. */
export function sleepAfter(minutes: number): SleepTimer {
  return { until: "time", minutes, secondsLeft: minutes * 60 };
}

/** Counts time with sound. */
export function countSleep(timer: SleepTimer, seconds: number): SleepTimer {
  if (timer.until === "chapterEnd") return timer;
  return { ...timer, secondsLeft: Math.max(0, timer.secondsLeft - seconds) };
}

/** Returns the seconds on the clock until the sound stops. */
export function secondsToSleep(timer: SleepTimer, secondsLeftInChapter: number): number {
  return timer.until === "time" ? timer.secondsLeft : secondsLeftInChapter;
}

/** Returns how loud the sound is so many seconds before it stops: 1 until it begins to fade, 0 at the end. */
export function volumeBefore(secondsLeft: number): number {
  return Math.min(1, Math.max(0, secondsLeft / FADE_SECONDS));
}
