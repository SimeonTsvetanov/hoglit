// What the shelf does when it hears of a book. The manifest names each listener under `hears`.
import type { ListenerOf } from "@app/core/contracts";
import { BOOK } from "@app/core/library";
import { storagePort } from "@app/platform/storage";
import { tellFinished } from "./finished-now.ts";
import { tellShelves } from "./shelf-store.ts";

/** Shows a new book. */
export const showNewBook: ListenerOf<"book.added"> = () => tellShelves((shelf) => shelf.reload());

/** Moves the book that is being read to the top. */
export const showNewPlace: ListenerOf<"position.changed"> = ({ editionId }) =>
  tellShelves((shelf) => shelf.reloadPlace(editionId));

/**
 * Remembers that a book is finished, and stops offering it. The fact itself was kept before: `shell.recorder` hears the event
 * first (docs/adr/001-what-a-reader-keeps.md, "Finishing").
 */
export const keepFinished: ListenerOf<"book.finished"> = async ({ bookId }, { bodyOf }) => {
  tellFinished(bookId);
  const storage = bodyOf(storagePort);
  const known = await storage.read(BOOK, bookId);
  if (!known.ok) throw cannotFinish(known.error);
  const book = known.value;
  if (book === undefined) throw cannotFinish(`No record "book" has the id ${bookId}.`);
  const kept = await storage.change(BOOK, bookId, (now = book) => ({
    ...now,
    isFinished: true,
    finishedAt: now.isFinished ? now.finishedAt : Date.now(),
  }));
  if (!kept.ok) throw cannotFinish(kept.error);
  await tellShelves((shelf) => shelf.reload());
};

/** The bus writes it down. The reader is not told: nothing is lost, and the end of the book sends the event again. */
function cannotFinish(cause: unknown): Error {
  return new Error(
    "The shelf still offers a book that was finished, because its record could not be changed. The cause follows; " +
      "docs/ERRORS.md says what a code means.",
    { cause },
  );
}
