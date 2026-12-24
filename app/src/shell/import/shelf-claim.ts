// Who may change the shelf. One import at a time, in all windows together: two that bring the same file, or two books with
// one cover, would otherwise take away what the other has just written, as soon as one of them fails. Whoever holds the
// shelf also knows that every arrival it did not write itself is left over from an app that ended.
import type { ModuleContext, Result } from "@app/core/contracts";
import { type Claim, storagePort } from "@app/platform/storage";
import { ARRIVAL } from "./records.ts";

/** What is claimed. No arrival has this id, because theirs are random. */
const SHELF = "shelf";

/** How often to ask again. Nobody tells when the shelf is free, and the reader does not notice a tenth of a second. */
const PAUSE_MS = 100;

/** Claims the shelf if it is free. The value is `undefined` while an import goes on, in this window or in another one. */
export function claimShelf(context: ModuleContext): Promise<Result<Claim | undefined>> {
  return context.bodyOf(storagePort).claim(ARRIVAL, SHELF);
}

/** Waits until the shelf is free and claims it. The value is `undefined` when the signal has ended the waiting. */
export async function waitForShelf(
  context: ModuleContext,
  signal: AbortSignal | undefined,
): Promise<Result<Claim | undefined>> {
  for (;;) {
    const shelf = await claimShelf(context);
    if (!shelf.ok || shelf.value !== undefined || signal?.aborted) return shelf;
    await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
  }
}
