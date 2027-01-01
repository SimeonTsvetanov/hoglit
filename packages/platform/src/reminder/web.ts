// The body for a browser: it has none. A page that is closed can only be woken by a server, and ours knows nobody.
import type { ReminderPort } from "./port.ts";

/** Says that this device cannot remind. */
export function createNoReminder(): ReminderPort {
  return { remind: undefined };
}
