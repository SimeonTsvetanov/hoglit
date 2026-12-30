// The covers of books whose records came back while the files beside them were gone: read from the books once more, each when it is
// wanted. Android may empty the web view, and a book that lies in a folder of the phone outlives that.
import type { ModuleContext } from "@app/core/contracts";
import { EDITION } from "@app/core/library";
import { fileOfBlob, storagePort, type StoredFilesPort } from "@app/platform/storage";
import { waitForShelf } from "./shelf-claim.ts";

/** Stored files that bring a lost cover back. */
export interface MendingFiles {
  /** Like the files given, but a cover that is gone comes back from its book, if that is still there. */
  readonly files: StoredFilesPort;
  /** Lets it begin, with the context of `shell.import`. Until then a file that is gone is gone. */
  readonly begin: (context: ModuleContext) => void;
}

/** Creates the files that mend. */
export function createMendingFiles(files: StoredFilesPort): MendingFiles {
  let context: ModuleContext | undefined;
  /** Each lost cover is asked for once, whatever comes of it. */
  const tried = new Map<string, Promise<void>>();
  /** One book after the other: each is read as a whole. */
  let last = Promise.resolve();

  const mendOnce = async (fingerprint: string, started: ModuleContext): Promise<void> => {
    const editionId = await findBookOf(fingerprint, started);
    if (editionId === undefined) return;
    last = last.then(() => mend(files, editionId, started));
    await last;
  };

  return {
    begin: (started) => {
      context = started;
    },
    files: {
      ...files,
      open: async (fingerprint) => {
        const opened = await files.open(fingerprint);
        if (!opened.ok || opened.value !== undefined || context === undefined) return opened;
        const mending = tried.get(fingerprint) ?? mendOnce(fingerprint, context);
        tried.set(fingerprint, mending);
        await mending;
        return files.open(fingerprint);
      },
    },
  };
}

/** Finds the edition with this cover. */
async function findBookOf(
  fingerprint: string,
  { bodyOf }: ModuleContext,
): Promise<string | undefined> {
  const editions = await bodyOf(storagePort).list(EDITION);
  if (!editions.ok) return undefined;
  return editions.value.records.find(({ cover }) => cover?.fingerprint === fingerprint)?.id;
}

/** Keeps the cover of a book again. When that cannot be, the shelf draws one of its own, as for a book without any. */
async function mend(
  files: StoredFilesPort,
  editionId: string,
  context: ModuleContext,
): Promise<void> {
  try {
    const opened = await files.open(editionId);
    if (!opened.ok || opened.value === undefined) return;
    // Behind an import of its own: the first screen comes through the same door, and has no use for it.
    const { readBook } = await import("./read-book.ts");
    const read = await readBook(context, { ...opened.value, name: "" });
    if (!read.ok || read.value.cover === undefined) return;
    const shelf = await waitForShelf(context, undefined);
    if (!shelf.ok) return;
    try {
      // The same bytes as before have the same name, and that one stands in the edition.
      await files.keep(fileOfBlob(new Blob([read.value.cover.bytes])));
    } finally {
      await shelf.value?.release();
    }
  } catch (cause: unknown) {
    console.error("The cover of a book was not read again:", cause);
  }
}
