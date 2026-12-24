// A number of bytes as a reader knows it, in the language of the app.
import type { AppLanguage } from "@app/core/contracts";

const KILOBYTE = 1024;
/** The units a size is written in, from the smallest. The browser knows their names. */
const UNITS = ["kilobyte", "megabyte", "gigabyte"] as const;

/** Writes a size as "12.6 MB". One of a few bytes counts as 0.1 kB: "0 kB" would say that there is nothing. */
export function writeBytes(bytes: number, language: AppLanguage): string {
  let size = bytes === 0 ? 0 : Math.max(bytes / KILOBYTE, 0.1);
  let unit = 0;
  // Compared as it will be written, with one decimal: else a little less than 1 GB would stand there as "1,024 MB".
  while (Math.round(size * 10) / 10 >= KILOBYTE && unit < UNITS.length - 1) {
    size /= KILOBYTE;
    unit += 1;
  }
  return new Intl.NumberFormat(language, {
    style: "unit",
    unit: UNITS[unit],
    maximumFractionDigits: 1,
  }).format(size);
}
