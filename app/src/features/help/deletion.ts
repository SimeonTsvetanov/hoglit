// How far the deletion of the reading history is. The question stands on a screen of its own and is gone before the answer
// comes, so the section in Settings, which tells the outcome, cannot learn it from its own state.
import type { Failure, ModuleContext, Result } from "@app/core/contracts";
import { useSyncExternalStore } from "react";
import { deleteHistory } from "../../shell/recorder/index.ts";

/** What the section in Settings has to say. */
export type Deletion =
  | { readonly step: "none" }
  | { readonly step: "running" }
  | { readonly step: "done" }
  | { readonly step: "failed"; readonly failure: Failure };

const NONE: Deletion = { step: "none" };

let current: Deletion = NONE;
const listeners = new Set<() => void>();

function show(next: Deletion): void {
  current = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/**
 * Deletes the reading history, and shows in Settings how it goes. While one deletion runs, another call does nothing. Never
 * rejects.
 *
 * @param context - The context of `feature.help`.
 */
export async function startDeletion(context: ModuleContext): Promise<void> {
  if (current.step === "running") return;
  show({ step: "running" });
  const deleted = await tryToDelete(context);
  if (deleted.ok) context.send("history.deleted", { at: Date.now() });
  if (!deleted.ok) show({ step: "failed", failure: deleted.error });
  // Settings was closed meanwhile. A failure waits for the reader, but "is deleted" would be wrong once they have read on.
  else show(listeners.size === 0 ? NONE : { step: "done" });
}

/** Deletes, and makes a failure of a mistake of ours as well: without a word, the reader would believe that all is gone. */
async function tryToDelete(context: ModuleContext): Promise<Result<void>> {
  try {
    return await deleteHistory(context.contextOf("shell.recorder"));
  } catch (cause: unknown) {
    console.error(
      "The reading history was not deleted. All of it is still stored, and the reader is told so. The cause follows: a " +
        "refusal of the storage has a code of its own, so this is a mistake of ours.",
      cause,
    );
    return { ok: false, error: { code: "HISTORY_NOT_DELETED", cause } };
  }
}

/** Forgets how the last deletion went, when Settings is closed: "is deleted" would be wrong for who comes back later. */
export function forgetOutcome(): void {
  if (current.step !== "running") show(NONE);
}

/** Returns how far the deletion is, and draws the component again when that changes. */
export function useDeletion(): Deletion {
  return useSyncExternalStore(subscribe, () => current);
}
