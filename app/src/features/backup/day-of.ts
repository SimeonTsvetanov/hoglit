// The day of a moment, for the name of a file and for the words of a screen.

const MS_PER_MINUTE = 60_000;

/** Returns the day by the clock of the reader, YYYY-MM-DD. In UTC a file of the late evening would have the name of another day. */
export function dayOf(time: number): string {
  const offsetMs = new Date(time).getTimezoneOffset() * MS_PER_MINUTE;
  return new Date(time - offsetMs).toISOString().slice(0, "2026-12-26".length);
}
