// The covers of books whose records came back while the files beside them were gone: read from the books once more.
import type { ModuleContext, Result } from "@app/core/contracts";
import { EDITION } from "@app/core/library";
import { fileOfBlob, storagePort, storedFilesPort } from "@app/platform/storage";
import { waitForShelf } from "./shelf-claim.ts";

/**
 * Keeps again the cover of every book on the shelf that has lost it, one after the other. A book whose own file is gone too stays
 * without one, and so does one whose cover cannot be read any more: the shelf draws a cover of its own for them.
 */
export async function mendCovers(context: ModuleContext): Promise<void> {
  const shelf = await waitForShelf(context, undefined);
  if (!shelf.ok) return;
  try {
    const coverless = await findCoverless(context);
    if (!coverless.ok) return;
    for (const id of coverless.value) await mendCover(context, id);
  } catch (cause: unknown) {
    console.error("The covers of the books were not read again:", cause);
  } finally {
    await shelf.value?.release();
  }
}

/** Returns the ids of the editions whose cover is not there. One that is off the shelf names no cover. */
async function findCoverless({ bodyOf }: ModuleContext): Promise<Result<readonly string[]>> {
  const editions = await bodyOf(storagePort).list(EDITION);
  if (!editions.ok) return editions;
  const files = await bodyOf(storedFilesPort).list();
  if (!files.ok) return files;
  const there = new Set(files.value.map(({ fingerprint }) => fingerprint));
  const coverless = editions.value.records.filter(
    ({ cover }) => cover !== undefined && !there.has(cover.fingerprint),
  );
  return { ok: true, value: coverless.map(({ id }) => id) };
}

async function mendCover(context: ModuleContext, editionId: string): Promise<void> {
  const files = context.bodyOf(storedFilesPort);
  const opened = await files.open(editionId);
  if (!opened.ok || opened.value === undefined) return;
  // Behind an import of its own: the first screen comes through the same door, and has no use for it.
  const { readBook } = await import("./read-book.ts");
  const read = await readBook(context, { ...opened.value, name: "" });
  if (!read.ok || read.value.cover === undefined) return;
  // The same bytes as before have the same name, and that one stands in the edition.
  await files.keep(fileOfBlob(new Blob([read.value.cover.bytes])));
}
