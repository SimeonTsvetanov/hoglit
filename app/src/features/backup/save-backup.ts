// Everything that the reader has here, on its way into one file.
import type { BookFile, ModuleContext, Result } from "@app/core/contracts";
import { DICTIONARY } from "@app/core/lookup";
import { EDITION, FILE, OWN_FONT } from "@app/core/library";
import type { Followed, PackedBackup } from "@app/engines/backup";
import { filesPort } from "@app/platform/files";
import { carrierPort, storagePort, storedFilesPort } from "@app/platform/storage";
import { appVersionOf } from "../../shell/recorder/index.ts";
import { CARRIED_KINDS } from "./carried-kinds.ts";
import { loadEngine } from "./load-engine.ts";

/** What a backup can be without: the files of the books and the dictionaries. */
export interface LargeFiles {
  /** By fingerprint. */
  readonly names: readonly string[];
  readonly bytes: number;
  /** How many of them are books. */
  readonly books: number;
}

/** What has to be known before the reader can choose. */
export interface FilesToChoose {
  /** Covers and fonts. They are small, and always in the backup. */
  readonly small: readonly string[];
  readonly large: LargeFiles;
}

/** Finds the files of the reader. */
export async function findFiles({ bodyOf }: ModuleContext): Promise<Result<FilesToChoose>> {
  const storage = bodyOf(storagePort);
  const [editions, fonts, books, dictionaries] = await Promise.all([
    storage.list(EDITION),
    storage.list(OWN_FONT),
    storage.list(FILE),
    storage.list(DICTIONARY),
  ]);
  if (!editions.ok) return editions;
  if (!fonts.ok) return fonts;
  if (!books.ok) return books;
  if (!dictionaries.ok) return dictionaries;
  const small = [
    ...editions.value.records.flatMap(({ cover }) => cover?.fingerprint ?? []),
    ...fonts.value.records.flatMap(({ files }) => files.map(({ fingerprint }) => fingerprint)),
  ];
  const large = [...books.value.records, ...dictionaries.value.records];
  return {
    ok: true,
    value: {
      small: [...new Set(small)],
      large: {
        names: large.map(({ id }) => id),
        bytes: large.reduce((sum, { bytes }) => sum + bytes, 0),
        books: books.value.records.length,
      },
    },
  };
}

/**
 * Packs the records and these files.
 *
 * @returns The backup, `undefined` after a stop, or why it cannot be made.
 */
export async function packFiles(
  context: ModuleContext,
  names: readonly string[],
  followed: Followed,
): Promise<Result<PackedBackup | undefined>> {
  const engine = await loadEngine();
  if (!engine.ok) return engine;
  const records = await context.bodyOf(carrierPort).copyOut(CARRIED_KINDS.map(({ kind }) => kind));
  if (!records.ok) return records;
  const files = await openFiles(context, names);
  if (!files.ok) return files;
  const appVersion = appVersionOf(context.contextOf("shell.recorder"));
  const about = { madeAt: Date.now(), appVersion };
  return engine.value.packBackup({ about, records: records.value, files: files.value }, followed);
}

/** Opens them. One that has gone since is left out: the backup of all others is worth more than none. */
async function openFiles(
  { bodyOf }: ModuleContext,
  names: readonly string[],
): Promise<Result<ReadonlyMap<string, BookFile>>> {
  const files = new Map<string, BookFile>();
  for (const name of names) {
    const file = await bodyOf(storedFilesPort).open(name);
    if (!file.ok) return file;
    if (file.value !== undefined) files.set(name, file.value);
  }
  return { ok: true, value: files };
}

/** Saves it where the reader wants it. Call it directly in the handler of a tap. `false` when they have closed the window that asks. */
export function saveFile(
  { bodyOf }: ModuleContext,
  name: string,
  backup: PackedBackup,
): Promise<Result<boolean>> {
  return bodyOf(filesPort).save({ name, content: asBlob(backup) ?? asFile(backup) });
}

const TYPE = "application/zip";

/** One `Blob` of all parts, which copies nothing: the browser takes each file from where it lies. Not where a file has none. */
function asBlob({ parts }: PackedBackup): Blob | undefined {
  const blobs = parts.map((part) => {
    if (part instanceof Uint8Array) return part;
    return "blob" in part && part.blob instanceof Blob ? part.blob : undefined;
  });
  const all = blobs.filter((part) => part !== undefined);
  return all.length === blobs.length ? new Blob(all, { type: TYPE }) : undefined;
}

const asFile = ({ size, read }: PackedBackup): BookFile & { readonly type: string } => ({
  type: TYPE,
  size,
  read,
});
