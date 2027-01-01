// Whether and when the reader wants to be reminded: how it is read and kept.
import { REMINDER, REMINDER_ID, type ReminderChoice, USUAL_REMINDER } from "@app/core/companion";
import type { Failure, ModuleContext } from "@app/core/contracts";
import { saveChoice, type StoragePort, storagePort } from "@app/platform/storage";
import { planAnew } from "./plan-anew.ts";

/** Reads the choice. What cannot be read counts as never chosen. */
export async function readChoice(storage: StoragePort): Promise<ReminderChoice> {
  const kept = await storage.read(REMINDER, REMINDER_ID);
  const { isOn, minute } = (kept.ok ? kept.value : undefined) ?? USUAL_REMINDER;
  return { isOn, minute };
}

/**
 * Keeps the choice and lets the phone plan anew.
 *
 * @returns Why it was not kept, or nothing.
 */
export async function keepChoice(
  context: ModuleContext,
  choice: ReminderChoice,
): Promise<Failure | undefined> {
  const saved = await saveChoice(context.bodyOf(storagePort), {
    kind: REMINDER,
    id: REMINDER_ID,
    fields: () => choice,
  });
  if (!saved.ok) return saved.error;
  await planAnew();
  return undefined;
}
