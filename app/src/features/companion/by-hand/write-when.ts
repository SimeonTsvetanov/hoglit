// Days and hours of what was written down, as a reader says them.
import type { AppLanguage } from "@app/core/contracts";
import { useLanguage, useWords, writeDay } from "../../../shell/words/index.ts";
import { byHandWords } from "./by-hand-words.ts";
import { dayBefore } from "./written-days.ts";

const clock = (language: AppLanguage): Intl.DateTimeFormat =>
  // The minutes are counted from a midnight of UTC, so no device can move them.
  new Intl.DateTimeFormat(language, { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
const MS_PER_MINUTE = 60_000;
const MINUTES_PER_DAY = 24 * 60;
/** Bulgarian writes "20:15 ч." for one time and for each of two. Beside a clock or the word for hour nobody needs it. */
const withoutUnit = (text: string): string => text.replaceAll(/\s?ч\./g, "");

/** Writes a minute of the day: "8:15 PM", "20:15". */
export const writeClock = (minute: number, language: AppLanguage): string =>
  withoutUnit(clock(language).format(minute * MS_PER_MINUTE));

/** Writes from when to when: "8:15 – 8:45 PM", "20:15 – 20:45", "23:45 – 0:15". */
export const writeSpan = (minute: number, minutes: number, language: AppLanguage): string =>
  minute + minutes < MINUTES_PER_DAY
    ? withoutUnit(
        clock(language).formatRange(minute * MS_PER_MINUTE, (minute + minutes) * MS_PER_MINUTE),
      )
    : // Over midnight formatRange would add both dates.
      `${writeClock(minute, language)} – ${writeClock(minute + minutes, language)}`;

/** Returns what names a day: "Today", "Yesterday", "24 December", and the year when it is another one. */
export function useDayName(today: string): (day: string) => string {
  const say = useWords(byHandWords);
  const [language] = useLanguage();
  return (day) => {
    if (day === today) return say("when.today");
    if (day === dayBefore(today)) return say("when.yesterday");
    return writeDay(day, language, day.slice(0, 4) !== today.slice(0, 4));
  };
}
