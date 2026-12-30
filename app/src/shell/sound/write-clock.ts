// A time in a recording, as a listener reads it.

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
