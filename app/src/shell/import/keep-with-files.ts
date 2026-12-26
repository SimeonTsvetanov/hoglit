// Files that come back together with their records, as out of a backup. Everything else that keeps a file knows its record
// first; here both come from outside, and the bytes have to be proven before a record may name them.
import type { BookFile, ModuleContext, Result } from "@app/core/contracts";
import { type StoredFilesPort, storedFilesPort } from "@app/platform/storage";
import { waitForShelf } from "./shelf-claim.ts";
import { removeUnnamed } from "./unnamed-files.ts";

interface FilesToKeep<Value> {
  /** By the fingerprint that each says it has. */
  readonly files: ReadonlyMap<string, BookFile>;
  /**
   * Writes the records that name them.
   *
   * @param there - The fingerprints of all files that are on the device now. One that came damaged is not among them.
   */
  readonly write: (there: ReadonlySet<string>) => Promise<Result<Value>>;
  /** Hears how many bytes are done, of how many. */
  readonly onProgress: (done: number, all: number) => void;
}

/**
 * Keeps files, and then writes their records. Nobody else changes the shelf meanwhile, in any window. After a failure none of
 * the files stays that no record names.
 */
export async function keepWithFiles<Value>(
  context: ModuleContext,
  { files, write, onProgress }: FilesToKeep<Value>,
): Promise<Result<Value>> {
  const storedFiles = context.bodyOf(storedFilesPort);
  const shelf = await waitForShelf(context, undefined);
  if (!shelf.ok) return shelf;
  const kept: string[] = [];
  try {
    const there = await keepMissing(storedFiles, { files, onProgress }, kept);
    if (!there.ok) return there;
    return await write(there.value);
  } finally {
    await removeUnnamed(context, kept);
    await shelf.value?.release();
  }
}

/**
 * Keeps those that are not here yet.
 *
 * @param kept - Gets the names of all that were kept, also when a later one fails.
 * @returns The fingerprints of all files that are here then.
 */
async function keepMissing(
  storedFiles: StoredFilesPort,
  { files, onProgress }: Pick<FilesToKeep<unknown>, "files" | "onProgress">,
  kept: string[],
): Promise<Result<ReadonlySet<string>>> {
  const before = await storedFiles.list();
  if (!before.ok) return before;
  const there = new Set(before.value.map(({ fingerprint }) => fingerprint));
  const all = [...files.values()].reduce((sum, { size }) => sum + size, 0);
  let done = 0;
  for (const [fingerprint, file] of files) {
    if (!there.has(fingerprint)) {
      const stored = await storedFiles.keep(file);
      if (!stored.ok) return stored;
      kept.push(stored.value.fingerprint);
      // Under another name than it says: its bytes were changed on the way. No record names it, so it goes again.
      if (stored.value.fingerprint === fingerprint) there.add(fingerprint);
    }
    done += file.size;
    onProgress(done, all);
  }
  return { ok: true, value: there };
}
