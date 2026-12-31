// A book leaves the shelf. Which records go and which stay: docs/adr/001-what-a-reader-keeps.md, "What stays when something is
// deleted".
import type { Edition, ModuleContext, Result, Stored } from "@app/core/contracts";
import { BOOK, EDITION, FILE, OWN_SHELF, withoutBook } from "@app/core/library";
import { type StoragePort, storagePort } from "@app/platform/storage";
import { removeUnnamed, waitForShelf } from "../../shell/import/index.ts";
import { isBeingRead } from "../../shell/recorder/index.ts";
import { silenceRecording } from "./silence-recording.ts";

const DONE: Result<void> = { ok: true, value: undefined };

/**
 * Closes the book if it still sounds in this window: the bar has it there while the reader looks at the shelf. Fails with
 * `BOOK_STILL_OPEN` while it is open in another one.
 */
export async function checkClosed(context: ModuleContext, bookId: string): Promise<Result<void>> {
  await silenceRecording(bookId);
  const editions = await context.bodyOf(storagePort).list(EDITION);
  if (!editions.ok) return editions;
  const ids = editions.value.records.filter((one) => one.bookId === bookId).map(({ id }) => id);
  const read = await isBeingRead(context.contextOf("shell.recorder"), new Set(ids));
  if (!read.ok) return read;
  return read.value ? { ok: false, error: { code: "BOOK_STILL_OPEN" } } : DONE;
}

/**
 * Takes a book off the shelf, frees its space and sends `book.removed`. What was read stays: its place, the sessions, the
 * facts, its title and how long its text is. It waits for an import that goes on in any window.
 *
 * @returns After a failure the book stands on the shelf, whole.
 */
export async function takeOffShelf(context: ModuleContext, bookId: string): Promise<Result<void>> {
  const shelf = await waitForShelf(context.contextOf("shell.import"), undefined);
  if (!shelf.ok) return shelf;
  try {
    return await takeHoldingShelf(context, bookId);
  } finally {
    await shelf.value?.release();
  }
}

async function takeHoldingShelf(context: ModuleContext, bookId: string): Promise<Result<void>> {
  const storage = context.bodyOf(storagePort);
  const closed = await checkClosed(context, bookId);
  if (!closed.ok) return closed;
  const book = await storage.read(BOOK, bookId);
  if (!book.ok) return book;
  // Another window has removed it meanwhile, and has sent the event.
  if (!book.value?.isOnShelf) return DONE;
  const known = book.value;
  // First, so that an app that ends right after it leaves no book on the shelf without its file.
  const taken = await storage.change(BOOK, bookId, (now = known) => ({ ...now, isOnShelf: false }));
  if (!taken.ok) return taken;
  await clearOwnShelves(storage, bookId);
  context.send("book.removed", { bookId });
  try {
    await freeSpace(context);
  } catch (cause: unknown) {
    // Not told as a failure: that would say that the book is still on the shelf.
    console.error(
      "The files of a removed book are still stored. The next removal tries again. The cause follows: a refusal of the " +
        "storage does not come here, so this is a mistake of ours.",
      cause,
    );
  }
  return DONE;
}

/**
 * Takes the book off the shelves of the reader too: its id tells which file it was, and nothing of a removed book may be left there
 * when the history is deleted. A failure is not told, because an id without its book shows nothing.
 */
async function clearOwnShelves(storage: StoragePort, bookId: string): Promise<void> {
  const shelves = await storage.list(OWN_SHELF);
  if (!shelves.ok) return;
  for (const shelf of shelves.value.records) {
    if (!shelf.books.includes(bookId)) continue;
    await storage.change(OWN_SHELF, shelf.id, (now = shelf) => ({
      ...now,
      books: withoutBook(now.books, bookId),
    }));
  }
}

/**
 * Removes the files and the covers of all books that are off the shelf: also of one whose removal was cut off earlier. A
 * failure is not told, because the book is gone as the reader wanted, and the next removal tries again.
 */
async function freeSpace(context: ModuleContext): Promise<void> {
  const storage = context.bodyOf(storagePort);
  const [books, editions, files] = await Promise.all([
    storage.list(BOOK),
    storage.list(EDITION),
    storage.list(FILE),
  ]);
  if (!books.ok || !editions.ok || !files.ok) return;
  const taken = new Set(books.value.records.filter((one) => !one.isOnShelf).map(({ id }) => id));
  const withFile = new Set(files.value.records.map(({ id }) => id));
  const left = editions.value.records.filter(
    ({ id, bookId, cover }) => taken.has(bookId) && (cover !== undefined || withFile.has(id)),
  );
  // The records first: no record may name a file that is not there.
  for (const edition of left) {
    await storage.change(EDITION, edition.id, (now = edition) => ({ ...now, cover: undefined }));
    await storage.remove(FILE, edition.id);
  }
  // Not simply all of them: another book can have the same cover.
  await removeUnnamed(context.contextOf("shell.import"), left.flatMap(listFiles));
}

const listFiles = ({ id, cover }: Stored<Edition>): readonly string[] =>
  cover === undefined ? [id] : [id, cover.fingerprint];
