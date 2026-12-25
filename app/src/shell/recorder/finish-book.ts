// The end of a book.
import type { ModuleContext } from "@app/core/contracts";
import { BOOK } from "@app/core/library";
import { storagePort } from "@app/platform/storage";

/**
 * Sends `book.finished`, unless the book is finished already. The record is read now, because another window may have finished
 * it since. When it cannot be read, the event is sent: a second fact changes no number, and one that is missing never comes
 * back.
 *
 * @param context - Of the module that has shown or played the end: it sends the event.
 */
export async function finishBook({ bodyOf, send }: ModuleContext, bookId: string): Promise<void> {
  const book = await bodyOf(storagePort).read(BOOK, bookId);
  if (!book.ok || book.value?.isFinished === false) send("book.finished", { bookId });
}
