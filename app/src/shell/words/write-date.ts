// Days and months as a reader says them. They come in as the records write them, YYYY-MM-DD and YYYY-MM.
import type { AppLanguage } from "@app/core/contracts";

const DAYS_PER_WEEK = 7;

/** The records hold the day of the reader. It is written in the time zone in which it is read, so no zone can move it. */
const dateOf = (day: string): Date => new Date(`${day}T12:00:00Z`);

function write(day: string, language: AppLanguage, form: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(language, { ...form, timeZone: "UTC" }).format(dateOf(day));
}

const withCapital = (text: string, language: AppLanguage): string =>
  text.slice(0, 1).toLocaleUpperCase(language) + text.slice(1);

/** Writes a day with its month: "22 December", "22 декември", with the year only when that is asked for. */
export function writeDay(day: string, language: AppLanguage, hasYear = false): string {
  return write(day, language, {
    day: "numeric",
    month: "long",
    ...(hasYear ? { year: "numeric" } : {}),
  });
}

/** Writes a month as a heading: "December", "Декември", with the year only when that is asked for. */
export function writeMonth(month: string, language: AppLanguage, hasYear = false): string {
  const year = hasYear ? ({ year: "numeric" } as const) : {};
  return withCapital(write(`${month}-01`, language, { month: "long", ...year }), language);
}

/**
 * Writes a month with its first three letters: "Dec", "дек". They tell all twelve apart in both languages; the short form of the
 * browser is a number in Bulgarian.
 */
export function writeShortMonth(month: string, language: AppLanguage): string {
  return write(`${month}-01`, language, { month: "long" }).slice(0, 3);
}

/** Writes the days of the week from Monday to Sunday, short for the eye and whole for the ear. */
export function writeWeekdays(
  language: AppLanguage,
): readonly { readonly short: string; readonly long: string }[] {
  return Array.from({ length: DAYS_PER_WEEK }, (_, index) => {
    const day = `2026-06-0${String(index + 1)}`; // 2026-06-01 was a Monday
    return {
      short: write(day, language, { weekday: "short" }),
      long: write(day, language, { weekday: "long" }),
    };
  });
}
