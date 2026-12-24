// How often the history was deleted in this window. A stored session shows by its absence that it was deleted; one that the
// storage has refused so far, because the device is full for example, can learn it only from here.
import type { ModuleContext } from "@app/core/contracts";

/** By the context of this module, as the tools are (tools.ts). */
const countByContext = new WeakMap<ModuleContext, number>();

/** Returns how often the history was deleted in this window since the app started. */
export function deletionsOf(context: ModuleContext): number {
  return countByContext.get(context) ?? 0;
}

/** Counts one more deletion. Call it as soon as the history is gone. */
export function countDeletion(context: ModuleContext): void {
  countByContext.set(context, deletionsOf(context) + 1);
}
