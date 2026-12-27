// The list of books stays on each device since 0.45 (docs/DECISIONS.md, 2026-12-27). Here the list that an earlier version has
// shared is taken back.
import type { Result } from "@app/core/contracts";
import { BOOK, EDITION, FILE } from "@app/core/library";
import { BOOK_LIST_CHOICE, BOOK_LIST_CHOICE_ID } from "@app/core/sync";
import { saveChoice, type StoragePort } from "@app/platform/storage";

/** The text of the consent that the versions up to 0.44 asked with. */
const ASKED_TEXT = 1;
/** No text was shown: the app has ended the list by itself, and has tidied the shelf of this device. */
const ENDED_TEXT = 2;

const DONE: Result<void> = { ok: true, value: undefined };

/**
 * Ends what an earlier version did with the consent to the list of books, once on every device that has an answer from then.
 *
 * The books that came from another device leave the shelf: their files were never here, so nothing of them could be opened. Their
 * records stay, as for every book that leaves the shelf. Then the answer becomes a no, which makes the server forget the list.
 */
export async function takeBookListBack(storage: StoragePort): Promise<Result<void>> {
  const answer = await storage.read(BOOK_LIST_CHOICE, BOOK_LIST_CHOICE_ID);
  if (!answer.ok) return answer;
  if (answer.value?.text !== ASKED_TEXT) return DONE;
  const tidied = await takeOffWithoutFile(storage);
  if (!tidied.ok) return tidied;
  return saveChoice(storage, {
    kind: BOOK_LIST_CHOICE,
    id: BOOK_LIST_CHOICE_ID,
    fields: () => ({ isKept: false, at: Date.now(), text: ENDED_TEXT }),
  });
}

/** Takes every book off the shelf of which no file is on this device. */
async function takeOffWithoutFile(storage: StoragePort): Promise<Result<void>> {
  const [books, editions, files] = await Promise.all([
    storage.list(BOOK),
    storage.list(EDITION),
    storage.list(FILE),
  ]);
  if (!books.ok) return books;
  if (!editions.ok) return editions;
  if (!files.ok) return files;
  const here = new Set(files.value.records.map(({ id }) => id));
  const readable = new Set(
    editions.value.records.filter(({ id }) => here.has(id)).map(({ bookId }) => bookId),
  );
  for (const book of books.value.records) {
    if (!book.isOnShelf || readable.has(book.id)) continue;
    const taken = await storage.change(BOOK, book.id, (now = book) => ({
      ...now,
      isOnShelf: false,
    }));
    if (!taken.ok) return taken;
  }
  return DONE;
}
