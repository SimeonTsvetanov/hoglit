// Which book the reader would go on with. The shell asks through the slot `app.to-continue`, for the button of a widget.
import { storagePort } from "@app/platform/storage";
import type { FindToContinue } from "../../shell/layers/index.ts";
import { arrangeShelf } from "./arrange-shelf.ts";
import { SCREEN_OF } from "./open-book.ts";
import { readRecords } from "./shelf-store.ts";

/** Finds the book with which the shelf begins. A recording only opens: it starts with its own button. */
export const findToContinue: FindToContinue = async ({ bodyOf }) => {
  const read = await readRecords(bodyOf(storagePort));
  const book = read && arrangeShelf(read.records).toContinue;
  return book && { name: SCREEN_OF[book.medium], bookId: book.id };
};
