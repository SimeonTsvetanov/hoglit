// Whether a book is on the shelf. The shell asks through the slot `app.has-book` when an address names one.
import { BOOK } from "@app/core/library";
import { storagePort } from "@app/platform/storage";
import type { HasBook } from "../../shell/layers/index.ts";

/** Reads the one record. One that cannot be read counts as there: "not on your shelf" would be untrue. */
export const hasBook: HasBook = async (bookId, { bodyOf }) => {
  const kept = await bodyOf(storagePort).read(BOOK, bookId);
  return !kept.ok || kept.value?.isOnShelf === true;
};
