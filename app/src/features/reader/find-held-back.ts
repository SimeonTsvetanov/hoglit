// Which book the app must not open by itself. The shell asks at every start, through the slot `app.held-back`.
import { BOOK } from "@app/core/library";
import { type StoragePort, storagePort } from "@app/platform/storage";
import type { FindHeldBack } from "../../shell/layers/index.ts";
import { UNSHOWN_BOOK } from "./records.ts";

/**
 * Finds a book whose opening has ended the app, and forgets its marks. So the reader is told once, and a book that they then
 * open themselves is marked anew.
 *
 * A book that cannot be read is held back too, without its title: the reading screen does not need that record, so it would
 * open the book and end again.
 */
export const findHeldBack: FindHeldBack = async (openingBookId, { bodyOf }) => {
  const storage = bodyOf(storagePort);
  const marks = await storage.list(UNSHOWN_BOOK);
  if (!marks.ok) return undefined;
  let heldBack: Awaited<ReturnType<FindHeldBack>>;
  for (const { id, bookId } of marks.value.records) {
    // Once a book is found, only its other marks are of interest: they would hold it back again at the next start.
    const askedFor = openingBookId ?? heldBack?.bookId ?? bookId;
    if (bookId !== askedFor || !(await takeIfLeftBehind(storage, id))) continue;
    const book = await storage.read(BOOK, bookId);
    if (book.ok && !book.value?.isOnShelf) continue;
    heldBack = { name: "full.reader", bookId, title: book.ok ? book.value?.title : undefined };
  }
  return heldBack;
};

/**
 * Removes a mark that was left behind, and tells whether it was. A window that is opening the book right now has claimed its
 * mark. One that has ended has lost its claim.
 */
async function takeIfLeftBehind(storage: StoragePort, id: string): Promise<boolean> {
  const claimed = await storage.claim(UNSHOWN_BOOK, id);
  if (!claimed.ok || claimed.value === undefined) return false;
  // Read again, now that nobody else has it: since the marks were listed, its window may have shown the book.
  const mark = await storage.read(UNSHOWN_BOOK, id);
  const isLeft = mark.ok && mark.value !== undefined;
  if (isLeft) await storage.remove(UNSHOWN_BOOK, id);
  await claimed.value.release();
  return isLeft;
}
