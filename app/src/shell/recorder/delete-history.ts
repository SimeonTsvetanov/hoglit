// "Delete my reading history". The only file of the app that asks for `eraserPort`, which can delete a fact: lint refuses it
// to all others.
import type { ModuleContext, Result } from "@app/core/contracts";
import { eraserPort } from "@app/platform/storage";
import { claimShelf } from "../import/index.ts";
import { countDeletion } from "./deletion-count.ts";

/**
 * Deletes for good what was read and when: the sessions, the running one too, the facts about books, and everything about
 * books that are no longer on the shelf. The books on the shelf stay, with their places, and so do two sums without a book
 * and without a date, so that the hedgehog keeps its level.
 *
 * It asks nobody: that is the work of the screen which calls it.
 *
 * @remarks
 * It is one step of the storage, so all of it is gone or nothing. A book that is open now, here or in another window, goes
 * on with a new session that knows nothing of the old one.
 *
 * @param context - The context of `shell.recorder`: a feature asks its own for it.
 * @returns After a failure nothing is deleted. `BOOKS_ARRIVING`: an import holds the shelf, so ask again a little later. It
 * may be bringing back the very book whose records would go.
 *
 * @example
 * const deleted = await deleteHistory(context.contextOf("shell.recorder"));
 */
export async function deleteHistory(context: ModuleContext): Promise<Result<void>> {
  const shelf = await claimShelf(context);
  if (!shelf.ok) return shelf;
  if (shelf.value === undefined) return { ok: false, error: { code: "BOOKS_ARRIVING" } };
  try {
    // Loaded now, because hardly anybody ever needs it: it would weigh on every start of the app.
    const { chooseWhatGoes } = await import("./what-goes.ts");
    const deleted = await context.bodyOf(eraserPort).erase(chooseWhatGoes);
    if (deleted.ok) countDeletion(context);
    return deleted;
  } finally {
    await shelf.value.release();
  }
}
