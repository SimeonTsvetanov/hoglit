// Remembers on the device that a book is being opened. A book can fill the memory of the browser, and then the tab ends in
// the middle: the mark is left behind, and find-held-back.ts reads it at the next start.
import type { ModuleContext } from "@app/core/contracts";
import { storagePort } from "@app/platform/storage";
import { UNSHOWN_BOOK } from "./records.ts";

/**
 * Marks a book, for the time until its first page is shown.
 *
 * @remarks
 * Each opening has a mark of its own: when a book is opened twice at once, the first to finish leaves the other one marked.
 * The claim tells a book that ended its window from one that is being opened in another window right now.
 *
 * Whoever leaves the page does not end like that: the browser says so before (`pagehide`), and the mark goes.
 *
 * When the storage refuses, the book opens all the same: a full disk must not keep anybody from reading.
 *
 * @param page - Says when it is left. The window of the app.
 * @returns The function that takes the mark away. A second time does nothing.
 */
export async function markUnshown(
  { bodyOf }: ModuleContext,
  bookId: string,
  page: EventTarget = window,
): Promise<() => Promise<void>> {
  const storage = bodyOf(storagePort);
  const id = crypto.randomUUID();
  const claiming = storage.claim(UNSHOWN_BOOK, id);
  const unmark = async (): Promise<void> => {
    page.removeEventListener("pagehide", onLeave);
    await storage.remove(UNSHOWN_BOOK, id);
    // Only now: a mark without a claim would be taken for one that was left behind.
    const claimed = await claiming;
    if (claimed.ok) await claimed.value?.release();
  };
  const onLeave = (): void => {
    void unmark();
  };
  // Before the mark is written, because the page can be left at any moment. The storage keeps the order in which it is asked,
  // so the removal comes after a writing that is under way.
  page.addEventListener("pagehide", onLeave);
  await claiming;
  await storage.change(UNSHOWN_BOOK, id, () => ({ bookId }));
  return unmark;
}
