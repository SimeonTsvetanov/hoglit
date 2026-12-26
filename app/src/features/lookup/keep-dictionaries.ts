// The way of a dictionary onto the device, and the way back: its one file first and then its record, and the other way round when
// it goes.
import type { ModuleContext, Result, Stored } from "@app/core/contracts";
import { DICTIONARY, type Dictionary } from "@app/core/lookup";
import type { GivenFile } from "@app/platform/files";
import { fileOfBlob, storagePort, storedFilesPort } from "@app/platform/storage";
import { removeUnnamed, waitForShelf } from "../../shell/import/index.ts";
import { loadEngine } from "./load-engine.ts";

/**
 * Reads every dictionary out of the files and keeps it. One that is there already stays as it is.
 *
 * @returns Their ids.
 */
export async function keepDictionaries(
  context: ModuleContext,
  files: readonly GivenFile[],
): Promise<Result<readonly string[]>> {
  const engine = await loadEngine();
  if (!engine.ok) return engine;
  const read = await engine.value.readDictionaries(files);
  if (!read.ok) return read;
  return whileShelfIsHeld(context, async (importing) => {
    const kept: string[] = [];
    try {
      for (const { file, ...about } of read.value) {
        const stored = await context.bodyOf(storedFilesPort).keep(fileOfBlob(file));
        if (!stored.ok) return stored;
        const { fingerprint, bytes } = stored.value;
        kept.push(fingerprint);
        const record: Dictionary = { ...about, bytes, addedAt: Date.now() };
        const written = await context
          .bodyOf(storagePort)
          .change(DICTIONARY, fingerprint, (before) => before ?? record);
        if (!written.ok) return written;
      }
      return { ok: true, value: kept };
    } finally {
      await removeUnnamed(importing, kept); // what was kept, and could not be written into a record
    }
  });
}

/** Removes a dictionary. The record goes first, or it would name a file that is not there. */
export function removeDictionary(
  context: ModuleContext,
  { id }: Stored<Dictionary>,
): Promise<Result<void>> {
  return whileShelfIsHeld(context, async (importing) => {
    const removed = await context.bodyOf(storagePort).remove(DICTIONARY, id);
    if (removed.ok) await removeUnnamed(importing, [id]);
    return removed;
  });
}

/** Holds the shelf meanwhile, or an import could take a file without a record away. */
async function whileShelfIsHeld<Value>(
  context: ModuleContext,
  work: (importing: ModuleContext) => Promise<Result<Value>>,
): Promise<Result<Value>> {
  const importing = context.contextOf("shell.import");
  const shelf = await waitForShelf(importing, undefined);
  if (!shelf.ok) return shelf;
  try {
    return await work(importing);
  } finally {
    await shelf.value?.release();
  }
}
