// The look that the reader has chosen: kept as a record, and shown at once.
import {
  createSubscribers,
  defineRecord,
  type Failure,
  filledTextField,
  type ModuleContext,
  type RecordKind,
  type Result,
} from "@app/core/contracts";
import { saveChoice, storagePort } from "@app/platform/storage";
import { useSyncExternalStore } from "react";
import { DEFAULT_CHOICE, type LookChoice, toLookChoice } from "./look-choice.ts";
import { readCopy, tellChoice } from "./look-copy.ts";

/** The look the reader chose: one record, `app`. Any text, so that a new look is no storage step. Without a choice there is none. */
export const LOOK: RecordKind<{ readonly look: string }> = defineRecord({
  name: "look",
  version: 14,
  fields: { look: filledTextField("look") },
});

/** The page has one look, so there is one choice. */
let current: LookChoice = DEFAULT_CHOICE;
/** What the record says. It is another one than `current` after a choice that could not be kept. */
let kept: LookChoice = DEFAULT_CHOICE;
const subscribers = createSubscribers((cause) => {
  console.error("A function that follows the choice of a look failed. Repair it:", cause);
});

function show(next: LookChoice): void {
  current = next;
  tellChoice(next);
  subscribers.callAll();
}

/**
 * Reads the choice at the start of the app. The first script has shown its copy already; the two differ only after the browser
 * has lost one of them.
 *
 * @param context - The context of `shell.look`.
 * @returns Why the record could not be read. The copy holds then.
 */
export async function startLook(context: ModuleContext): Promise<Failure | undefined> {
  const record = await context.bodyOf(storagePort).read(LOOK, "app");
  const [shown, chosen] = [readCopy(), toLookChoice(record.ok ? record.value?.look : undefined)];
  if (!record.ok || chosen === shown) current = shown;
  else show(chosen);
  kept = current;
  return record.ok ? undefined : record.error;
}

/**
 * Shows a look at once, and keeps it. When it cannot be kept, it holds until the app is closed, and the answer says why.
 *
 * @param context - The context of `shell.look`.
 * @returns Whether it is another choice than the one kept before. Whoever calls then sends `look.changed`.
 */
export async function chooseLook(
  context: ModuleContext,
  next: LookChoice,
): Promise<Result<{ readonly isNew: boolean }>> {
  show(next);
  const saved = await saveChoice(context.bodyOf(storagePort), {
    kind: LOOK,
    id: "app",
    fields: () => ({ look: current }),
  });
  if (!saved.ok) return saved;
  const isNew = next !== kept;
  kept = next;
  return { ok: true, value: { isNew } };
}

/** Returns what the reader has chosen, and draws the component again when that changes. */
export function useLookChoice(): LookChoice {
  return useSyncExternalStore(subscribers.add, () => current);
}
