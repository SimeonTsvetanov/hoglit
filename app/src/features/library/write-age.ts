// How long ago something was, as one says it: "3 weeks".
import type { AppLanguage } from "@app/core/contracts";

const DAY = 24 * 60 * 60 * 1_000;
/** The units in days, the longest first. A month and a year are as long as they are on average. */
const UNITS = [
  { unit: "year", days: 365.25 },
  { unit: "month", days: 30.44 },
  { unit: "week", days: 7 },
  { unit: "day", days: 1 },
] as const;

/** Writes the time between two moments in one unit. `undefined` when it is less than a day. */
export function writeAge(since: number, now: number, language: AppLanguage): string | undefined {
  const days = (now - since) / DAY;
  const fitting = UNITS.find((one) => days >= one.days);
  if (fitting === undefined) return undefined;
  return new Intl.NumberFormat(language, {
    style: "unit",
    unit: fitting.unit,
    unitDisplay: "long",
  })
    .format(Math.floor(days / fitting.days))
    .replaceAll(" ", "\u00a0");
}
