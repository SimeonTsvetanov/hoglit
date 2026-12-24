// The three records of a book, in the order that keeps the shelf whole: the edition, the book, and last the `file`, which
// says that every byte is there (docs/adr/003-where-the-files-of-books-lie.md, "The rules for whoever writes it").
import type { Edition, Failure, Result, Stored } from "@app/core/contracts";
import { type Book, BOOK, type BookDescription, EDITION, FILE } from "@app/core/library";
import type { StoragePort, StoredFile } from "@app/platform/storage";
import { changeRecord } from "./change-record.ts";

/** A book whose bytes are all kept, and what its records will hold. */
export interface KeptBook {
  readonly original: StoredFile;
  readonly description: BookDescription;
  readonly format: string;
  readonly cover: Edition["cover"];
  readonly outline: Edition["outline"];
  /** What the recording holds; missing for a text. */
  readonly recording: Edition["recording"];
}

/** Where the book is now. */
export interface ShelvedBook {
  readonly bookId: string;
  /** `false` when it stood on the shelf before, with its file. */
  readonly isNew: boolean;
}

/** The book on the shelf, or why it is not there. */
export type ShelfAnswer =
  | { readonly ok: true; readonly value: ShelvedBook }
  | {
      readonly ok: false;
      readonly error: Failure;
      /**
       * `true` when some of its records could not be taken back. Then its bytes and its arrival have to stay, because with
       * them the next start can finish the book, as after a crash.
       */
      readonly isHalfDone?: boolean;
    };

/** A record that was written. */
interface Written<Fields> {
  /** What it was; `undefined` when there was none. */
  readonly before: Stored<Fields> | undefined;
  /** Takes back what was written, and nothing that somebody else has changed since. */
  readonly takeBack: () => Promise<Result<void>>;
}

const NOTHING_TO_TAKE_BACK: Result<void> = { ok: true, value: undefined };

/**
 * Writes the records of a book. When one cannot be written, those before it are taken back, so the shelf is as before,
 * unless the answer says `isHalfDone`.
 *
 * @remarks
 * A book that was taken off the shelf comes back with a new `addedAt`; what is known of it stays, such as a corrected title.
 * One that stands on the shelf keeps everything, and gets a cover or a count only when it had none.
 */
export async function putOnShelf(storage: StoragePort, book: KeptBook): Promise<ShelfAnswer> {
  const { fingerprint, bytes } = book.original;
  const edition = await writeEdition(storage, book);
  if (!edition.ok) return edition;
  // Not always its own id: a text can belong to the book that began with a recording.
  const bookId = edition.value.before?.bookId ?? fingerprint;
  const shelved = await writeBook(storage, bookId, book.description);
  if (!shelved.ok) return takeBackAll([edition.value], shelved.error);
  const file = await changeRecord(storage, FILE, fingerprint, () => ({ bytes }));
  if (!file.ok) return takeBackAll([shelved.value, edition.value], file.error);
  // Without its `file` a book on the shelf is one that an earlier import left half done, and nobody has heard of it.
  const stoodThere = shelved.value.before?.isOnShelf === true && file.value !== undefined;
  return { ok: true, value: { bookId, isNew: !stoodThere } };
}

/**
 * Writes a new edition. One that is known stays, but gets what it misses: the cover that it lost when its book left the shelf,
 * and the count of its text if that failed before.
 */
async function writeEdition(
  storage: StoragePort,
  { original: { fingerprint }, format, cover, outline, recording }: KeptBook,
): Promise<Result<Written<Edition>>> {
  const edition = await changeRecord(storage, EDITION, fingerprint, (before) => {
    const medium = recording === undefined ? "text" : "audio";
    const known: Edition = before ?? { bookId: fingerprint, medium, format };
    return {
      ...known,
      cover: known.cover ?? cover,
      outline: known.outline ?? outline,
      recording: known.recording ?? recording,
    };
  });
  if (!edition.ok) return edition;
  const before = edition.value;
  const takeBack = async (): Promise<Result<void>> => {
    if (before === undefined) return storage.remove(EDITION, fingerprint);
    // A new count stays: it is true of these bytes, whatever becomes of the import.
    if (before.cover !== undefined) return NOTHING_TO_TAKE_BACK;
    return storage.change(EDITION, fingerprint, (now = before) =>
      now.cover?.fingerprint === cover?.fingerprint ? { ...now, cover: undefined } : now,
    );
  };
  return { ok: true, value: { before, takeBack } };
}

/** Writes a new book, or puts a known one back on the shelf. */
async function writeBook(
  storage: StoragePort,
  bookId: string,
  description: BookDescription,
): Promise<Result<Written<Book>>> {
  const book = await changeRecord(storage, BOOK, bookId, (before) => {
    if (before?.isOnShelf) return before;
    const known = before ?? { ...description, isFinished: false };
    return { ...known, addedAt: Date.now(), isOnShelf: true };
  });
  if (!book.ok) return book;
  const before = book.value;
  const takeBack = async (): Promise<Result<void>> => {
    if (before === undefined) return storage.remove(BOOK, bookId);
    if (before.isOnShelf) return NOTHING_TO_TAKE_BACK;
    const { addedAt } = before;
    return storage.change(BOOK, bookId, (now = before) => ({ ...now, addedAt, isOnShelf: false }));
  };
  return { ok: true, value: { before, takeBack } };
}

/** Takes records back, the last one that was written first, and hands on why the import failed. */
async function takeBackAll(
  written: readonly Pick<Written<unknown>, "takeBack">[],
  error: Failure,
): Promise<ShelfAnswer> {
  for (const { takeBack } of written) {
    // The rest stays too, because a book without its edition is worse than one that the next start finishes.
    if (!(await takeBack()).ok) return { ok: false, error, isHalfDone: true };
  }
  return { ok: false, error };
}
