// The reminders of an Android phone. The modules say when it reminds and with which words; Kotlin keeps the plan and shows them, also
// while the app is closed: reminder/ReminderPlugin.kt.
import type { FollowReminder } from "./shell/layers/index.ts";
import type { Registry } from "./shell/registry/index.ts";
import type { Words } from "./shell/words/index.ts";

/** Lets the modules keep the reminders true, from now on. */
export async function followReminders(registry: Registry, words: Words): Promise<void> {
  for (const module of registry.running()) {
    const load = "slots" in module ? module.slots["app.reminder"] : undefined;
    const follow = (await load?.()) as FollowReminder | undefined; // because `Feature` has checked the slot
    follow?.({ context: registry.contextOf(module.id), words });
  }
}
