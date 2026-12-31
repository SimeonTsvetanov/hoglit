// Whether a book is on the shelf. The shell asks through the slot `app.has-book` when an address names one.
import { BOOK, OWN_SHELF } from "@app/core/library";
import { storagePort } from "@app/platform/storage";
import type { HasBook } from "../../shell/layers/index.ts";

/**
 * Reads the one record. One that cannot be read counts as there: "not on your shelf" would be untrue. A sheet about a shelf of the
 * reader is opened with the id of that shelf, so this is known here too.
 */
export const hasBook: HasBook = async (bookId, { bodyOf }) => {
  const storage = bodyOf(storagePort);
  const kept = await storage.read(BOOK, bookId);
  if (!kept.ok || kept.value !== undefined) return !kept.ok || kept.value?.isOnShelf === true;
  const shelf = await storage.read(OWN_SHELF, bookId);
  return !shelf.ok || shelf.value !== undefined;
};
