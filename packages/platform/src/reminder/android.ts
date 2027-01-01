// The body for the Android app. Kotlin keeps the plan, lets Android wake it and shows each reminder:
// android/app/src/main/java/com/hoglit/app/reminder.
import type { ReminderLeave, ReminderPort } from "./port.ts";

/** How a page calls Kotlin: what Capacitor puts into it, as far as it is used here. */
export interface ReminderBridge {
  /** One call, one answer. */
  readonly nativePromise: (
    plugin: "Reminder",
    method: "leave" | "ask" | "openSettings" | "plan",
    options: object,
  ) => Promise<unknown>;
}

/**
 * Lets the phone remind the reader.
 *
 * @param bridge - `window.Capacitor`, which is there before the first script of the page.
 */
export function createAndroidReminder(bridge: ReminderBridge): ReminderPort {
  const ask = async (method: "leave" | "ask"): Promise<ReminderLeave> => {
    // because both halves are ours and are released together
    const { leave } = (await bridge.nativePromise("Reminder", method, {})) as {
      readonly leave: ReminderLeave;
    };
    return leave;
  };
  return {
    remind: {
      leave: () => ask("leave"),
      ask: () => ask("ask"),
      openSettings: async () => {
        await bridge.nativePromise("Reminder", "openSettings", {});
      },
      plan: async (reminders) => {
        await bridge.nativePromise("Reminder", "plan", { reminders });
      },
    },
  };
}
