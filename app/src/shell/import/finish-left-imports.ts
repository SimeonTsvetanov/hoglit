// The look at the start for books that the last app has left on the way. Nearly always there are none, so what it takes to finish
// one is loaded only when one is found.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { storagePort } from "@app/platform/storage";
import { ARRIVAL } from "./records.ts";
import { claimShelf } from "./shelf-claim.ts";

/** Tells the reader of a failure that no screen has asked for. */
export type TellReader = (failure: Failure) => void;

/**
 * Finishes or removes what an interrupted import has left, in the background. For the start of the app, `show-app.tsx`.
 *
 * @remarks
 * A file that ends the app each time it is read cannot end every start: it was read once before its bytes were kept.
 *
 * @param context - The context of `shell.import`.
 * @param tellReader - Hears of each book that has to wait, with the reason, and once, by name, of all that did not arrive.
 * @returns When it is done. It never rejects and nobody has to wait: whatever goes wrong here, the app opens all the same.
 */
export async function finishLeftImports(
  context: ModuleContext,
  tellReader: TellReader,
): Promise<void> {
  try {
    const shelf = await claimShelf(context);
    if (!shelf.ok) {
      tellReader(shelf.error);
      return;
    }
    // Another window is importing, so what is on its way may be its own. A later start finds what is not.
    if (shelf.value === undefined) return;
    try {
      await finishHoldingShelf(context, tellReader);
    } finally {
      await shelf.value.release();
    }
  } catch (cause: unknown) {
    console.error(
      "What the last import has left was not cleared up. It is still stored, and the next start tries again. The cause " +
        "follows: without a connection a part of the app may be missing. A refusal of the storage is told to the reader, so " +
        "everything else is a mistake of ours.",
      cause,
    );
  }
}

async function finishHoldingShelf(context: ModuleContext, tellReader: TellReader): Promise<void> {
  const found = await context.bodyOf(storagePort).list(ARRIVAL);
  if (!found.ok) {
    tellReader(found.error);
    return;
  }
  const { records, unread } = found.value;
  if (records.length + unread.length === 0) return;
  const { endArrivals } = await import("./left-arrivals.ts");
  await endArrivals(context, found.value, tellReader);
}
