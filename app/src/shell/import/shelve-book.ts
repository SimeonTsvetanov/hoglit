// The second half of an import, from the moment the original is kept. A new import goes through it, and so does one that
// the next start finishes.
import type { Edition, ModuleContext, Picture, Result } from "@app/core/contracts";
import { EDITION } from "@app/core/library";
import { fileOfBlob, storagePort, type StoredFile, storedFilesPort } from "@app/platform/storage";
import { putOnShelf, type ShelfAnswer } from "./put-on-shelf.ts";
import type { BookInFile } from "./read-book.ts";
import { removeUnnamed } from "./unnamed-files.ts";

/**
 * Keeps the cover, writes the records, the one that says "every byte is there" last, and sends `book.added` when it is a new
 * book. After a failure records and cover are as before, unless the answer says `isHalfDone`. Only for who holds the shelf.
 */
export async function shelveBook(
  context: ModuleContext,
  { cover: picture, ...book }: BookInFile,
  original: StoredFile,
): Promise<ShelfAnswer> {
  const cover = await keepCover(context, original.fingerprint, picture);
  if (!cover.ok) return cover;
  const kept = { ...book, original, cover: cover.value };
  const shelved = await putOnShelf(context.bodyOf(storagePort), kept);
  if (!shelved.ok) {
    // It stays when the edition could not be taken back, because that one still names it.
    if (cover.value !== undefined) await removeUnnamed(context, [cover.value.fingerprint]);
    return shelved;
  }
  if (shelved.value.isNew) context.send("book.added", { bookId: shelved.value.bookId });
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
