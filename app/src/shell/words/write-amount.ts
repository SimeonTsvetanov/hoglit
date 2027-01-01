// Lengths of time, hours and counts as a reader says them, in the language of the app.
import type { AppLanguage } from "@app/core/contracts";

const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;

function writeUnit(amount: number, unit: string, language: AppLanguage): string {
  return new Intl.NumberFormat(language, { style: "unit", unit, unitDisplay: "short" }).format(
    amount,
  );
}

/** Writes minutes as "35 min" or "2 hr 10 min". From ten hours on the minutes say nothing any more. */
export function writeMinutes(minutes: number, language: AppLanguage): string {
  if (minutes < MINUTES_PER_HOUR) return writeUnit(minutes, "minute", language);
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const left = minutes % MINUTES_PER_HOUR;
  const inHours = writeUnit(hours, "hour", language);
  return left === 0 || hours >= 10 ? inHours : `${inHours} ${writeUnit(left, "minute", language)}`;
}

/** Writes seconds as whole minutes and hours. */
export function writeSeconds(seconds: number, language: AppLanguage): string {
  return writeMinutes(Math.floor(seconds / SECONDS_PER_MINUTE), language);
}

/** Writes days as "1 day" or "4 days". The number and its word stay on one line. */
export function writeDays(days: number, language: AppLanguage): string {
  return new Intl.NumberFormat(language, {
    style: "unit",
    unit: "day",
    unitDisplay: "long",
  })
    .format(days)
    .replaceAll(" ", "\u00a0");
}

/** Writes an hour of the day, 0 to 23, as this language does: "9 PM", "21 ч.". */
export function writeHour(hour: number, language: AppLanguage): string {
  // Any day does. Its own time zone keeps the hour whatever the device is set to.
  return new Intl.DateTimeFormat(language, { hour: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(2026, 0, 1, hour)),
  );
}

/** Writes a minute of the day: "8:15 PM", "20:15". Bulgarian would add "ч.", which nobody needs beside a clock. */
export function writeClock(minute: number, language: AppLanguage): string {
  return new Intl.DateTimeFormat(language, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  })
    .format(new Date(Date.UTC(2026, 0, 1, 0, minute)))
    .replace(/\s?ч\./, "");
}

/** Writes a count: "1,240". */
export function writeCount(count: number, language: AppLanguage): string {
  return new Intl.NumberFormat(language).format(count);
}
