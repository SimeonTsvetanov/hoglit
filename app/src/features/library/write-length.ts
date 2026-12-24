// How long something still takes, as one says it: "3 hr 20 min".
import type { AppLanguage } from "@app/core/contracts";

const MINUTE = 60;
const HOUR = 60;

/** Writes seconds as hours and minutes. Less than a minute is one: "0 min left" would be untrue before the end. */
export function writeLength(seconds: number, language: AppLanguage): string {
  const all = Math.max(1, Math.round(seconds / MINUTE));
  const parts = [
    [Math.floor(all / HOUR), "hour"],
    [all % HOUR, "minute"],
  ] as const;
  return parts
    .filter(([count]) => count > 0)
    .map(([count, unit]) =>
      new Intl.NumberFormat(language, { style: "unit", unit, unitDisplay: "short" }).format(count),
    )
    .join(" ")
    .replaceAll(" ", "\u00a0");
}
