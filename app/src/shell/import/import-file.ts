// One file on its way to the shelf. The order of the steps is the whole point: whenever the app ends, the next start can
// tell what to finish and what to remove (docs/adr/001-what-a-reader-keeps.md, `arrival`).
import type { Edition, ModuleContext, Picture, Result } from "@app/core/contracts";
import { EDITION, FILE } from "@app/core/library";
import type { GivenFile } from "@app/platform/files";
import { fileOfBlob, storagePort, storedFilesPort } from "@app/platform/storage";
import { putOnShelf, type ShelfAnswer, type ShelvedBook } from "./put-on-shelf.ts";
import { type BookInFile, readBook } from "./read-book.ts";
import { ARRIVAL } from "./records.ts";

/**
 * Brings one file to the shelf and sends `book.added` when it is a new book.
 *
 * 1. The arrival is written, with the name of the file.
 * 2. The file is recognised and read. Nothing of a file that is no book is ever kept.
 * 3. The original is kept, and the arrival names its fingerprint; then the cover.
 * 4. The records are written, the one that says "every byte is there" last.
 * 5. The event is sent.
 * 6. The arrival is removed. It stays only when a failure could not be taken back, so that the next start can finish the book.
 */
export async function importFile(
  context: ModuleContext,
  file: GivenFile,
): Promise<Result<ShelvedBook>> {
  const storage = context.bodyOf(storagePort);
  const arrivalId = crypto.randomUUID();
  const noted = await storage.change(ARRIVAL, arrivalId, () => ({ name: file.name }));
  if (!noted.ok) return noted;
  const read = await readBook(context, file);
  const shelved: ShelfAnswer = read.ok
    ? await keepBook(context, { file, book: read.value, arrivalId })
    : read;
  if (shelved.ok && shelved.value.isNew) {
    context.send("book.added", { bookId: shelved.value.bookId });
  }
  if (!shelved.ok && shelved.isHalfDone) return shelved;
  // When this fails, the answer stays as it is, and the next start meets the arrival. After a book that was added there is
  // nothing left to do. A refused file is named once more, or becomes a book after all if its bytes could not go either.
  await storage.remove(ARRIVAL, arrivalId);
  return shelved;
}

/** What {@link keepBook} needs. */
interface BookToKeep {
  readonly file: GivenFile;
  readonly book: BookInFile;
  readonly arrivalId: string;
}

/** Keeps the bytes and writes the records. After a failure neither is left, unless the answer says that it is half done. */
async function keepBook(
  context: ModuleContext,
  { file, book, arrivalId }: BookToKeep,
): Promise<ShelfAnswer> {
  const storage = context.bodyOf(storagePort);
  const files = context.bodyOf(storedFilesPort);
  const original = await files.keep(file);
  if (!original.ok) return original;
  const editionId = original.value.fingerprint;
  const named = await storage.change(ARRIVAL, arrivalId, () => ({ name: file.name, editionId }));
  if (!named.ok) {
    await removeUnnamed(context, arrivalId, [editionId]);
    return named;
  }
  const cover = await keepCover(context, editionId, book.cover);
  if (!cover.ok) {
    await removeUnnamed(context, arrivalId, [editionId]);
    return cover;
  }
  const shelved = await putOnShelf(storage, {
    ...book,
    original: original.value,
    cover: cover.value,
  });
  if (!shelved.ok && !shelved.isHalfDone) {
    await removeUnnamed(context, arrivalId, [editionId, cover.value?.fingerprint]);
  }
  return shelved;
}

/**
 * Keeps the picture as the file gives it. An edition that has a cover already stays with that one, and the picture is not
 * even written: to find out later that nobody names it, every record would have to be read, for every known book.
 */
async function keepCover(
  context: ModuleContext,
  editionId: string,
  picture: Picture | undefined,
): Promise<Result<Edition["cover"]>> {
  const known = await context.bodyOf(storagePort).read(EDITION, editionId);
  if (!known.ok) return known;
  if (known.value?.cover !== undefined || picture === undefined) {
    return { ok: true, value: known.value?.cover };
  }
  const { bytes, mediaType } = picture;
  const kept = await context.bodyOf(storedFilesPort).keep(fileOfBlob(new Blob([bytes])));
  return kept.ok ? { ok: true, value: { fingerprint: kept.value.fingerprint, mediaType } } : kept;
}

/**
 * Removes those of the files that no record names but this arrival. Another book can have the same cover, the book itself
 * may have stood on the shelf before, and another arrival can wait for the next start to finish the same book.
 */
async function removeUnnamed(
  context: ModuleContext,
  arrivalId: string,
  fingerprints: readonly (string | undefined)[],
): Promise<void> {
  const storage = context.bodyOf(storagePort);
  const originals = await storage.list(FILE);
  const editions = await storage.list(EDITION);
  const arrivals = await storage.list(ARRIVAL);
  // A record that cannot be read may name one of them, so they stay: too much is better than a book without its file.
  if (!originals.ok || !editions.ok || !arrivals.ok) return;
  if ([originals, editions, arrivals].some(({ value }) => value.unread.length > 0)) return;
  const others = arrivals.value.records.filter(({ id }) => id !== arrivalId);
  const named = new Set([
    ...originals.value.records.map(({ id }) => id),
    ...editions.value.records.map(({ cover }) => cover?.fingerprint),
    ...others.map(({ editionId }) => editionId),
  ]);
  for (const fingerprint of fingerprints) {
    if (fingerprint === undefined || named.has(fingerprint)) continue;
    await context.bodyOf(storedFilesPort).remove(fingerprint);
  }
}
