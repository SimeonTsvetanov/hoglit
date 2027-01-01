// Reminders of the phone itself: notifications at planned moments, which come also while the app is closed. Nothing leaves the
// device for them, and no server knows of them.
import { definePort, type Port } from "@app/core/contracts";

/** One reminder. Its words are finished: nobody is there to choose them when it comes. */
export interface Reminder {
  /** The moment on the clock of the reader, wherever they are by then: `"2027-01-02T20:00"`. */
  readonly at: string;
  /** Who reminds. */
  readonly title: string;
  readonly text: string;
}

/**
 * Whether the app may remind. `"open"`: the reader was never asked, and the phone would ask now. `"refused"`: they said no, or have
 * turned the notifications of this app off in the settings of the phone.
 */
export type ReminderLeave = "given" | "refused" | "open";

/**
 * Lets the device remind the reader. Every body keeps the promises of the kit, `test/kit.ts`.
 *
 * @example
 * const { remind } = context.bodyOf(reminderPort);
 * if (remind !== undefined && (await remind.leave()) === "open") await remind.ask();
 */
export interface Reminders {
  /** Tells whether the app may remind. It can change whenever the app is not in front. */
  readonly leave: () => Promise<ReminderLeave>;
  /** Lets the phone ask the reader, when it still does that, and tells what holds afterwards. */
  readonly ask: () => Promise<ReminderLeave>;
  /** Opens the settings of the phone at the notifications of this app. */
  readonly openSettings: () => Promise<void>;
  /**
   * Puts these reminders in the place of all that were planned, and takes away one that the reader still sees. Without leave they
   * are planned all the same, and nobody sees them. One that comes due while the app is in front, or plays, is left out.
   *
   * @param reminders - In the order in which they come. None: nobody is reminded any more.
   */
  readonly plan: (reminders: readonly Reminder[]) => Promise<void>;
}

/** What a device has: `remind` is missing where nothing can remind while the app is closed, as in a browser. */
export interface ReminderPort {
  readonly remind: Reminders | undefined;
}

/** Stands for the reminders of the device: a composition root binds a body to it. */
export const reminderPort: Port<ReminderPort> = definePort("platform.reminder");
