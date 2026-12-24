// Times as a listener reads and hears them.

const MINUTE = 60;
const HOUR = 60 * MINUTE;

const twoDigits = (count: number): string => String(count).padStart(2, "0");

/** Writes a time as a clock does: 75 → "1:15", 3675 → "1:01:15". */
export function writeClock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / HOUR);
  const minutes = Math.floor((whole % HOUR) / MINUTE);
  const rest = twoDigits(whole % MINUTE);
  return hours > 0
    ? `${String(hours)}:${twoDigits(minutes)}:${rest}`
    : `${String(minutes)}:${rest}`;
}

/** Writes a time in words, in short or in full, as the language does: "1 hr 5 min", "1 hour 5 minutes". */
export function writeDuration(
  seconds: number,
  { language, unitDisplay }: { readonly language: string; readonly unitDisplay: "short" | "long" },
): string {
  const whole = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(whole / MINUTE);
  const parts = [
    [Math.floor(minutes / 60), "hour"],
    [minutes % 60, "minute"],
    // Below a minute alone: "2 minutes 13 seconds" is more than anybody asks for.
    [minutes === 0 ? whole : 0, "second"],
  ] as const;
  const written = parts
    .filter(([count, unit]) => count > 0 || (whole === 0 && unit === "second"))
    .map(([count, unit]) =>
      new Intl.NumberFormat(language, { style: "unit", unit, unitDisplay }).format(count),
    );
  return written.join(" ");
}

/** Writes a speed: "1.25×", in Bulgarian "1,25×". */
export function writeSpeed(speed: number, language: string): string {
  return `${new Intl.NumberFormat(language, { maximumFractionDigits: 2 }).format(speed)}×`;
}
