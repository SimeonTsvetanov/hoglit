// Fonts that the reader hands over become fonts of the list: read, tried out, kept, and written into one record for each family.
// The way back is here too, so that whoever has added one can also take it away without a connection.
import type { Bytes, Failure, ModuleContext, Result, Stored } from "@app/core/contracts";
import { OWN_FONT, type OwnFont, type OwnFontFile } from "@app/core/library";
import type { GivenFile } from "@app/platform/files";
import { storagePort, storedFilesPort } from "@app/platform/storage";
import { removeUnnamed, waitForShelf } from "../../../shell/import/index.ts";
import { isFontMark } from "./open-tables.ts";
import { type AboutFont, readFont } from "./read-font.ts";
import { tryFont } from "./try-font.ts";

/** What became of the files. */
export interface AddedFonts {
  /** The ids of the fonts that they belong to, each once. */
  readonly ids: readonly string[];
  /** Why some of the files, or all, are not there. */
  readonly failure: Failure | undefined;
}

/** A file that is a font, and what is known of it. */
interface GoodFile {
  readonly file: GivenFile;
  readonly about: AboutFont & { readonly hasCyrillic: boolean };
}

/** Adds each file that is a font. A bad one keeps no other back. */
export async function addFonts(
  context: ModuleContext,
  files: readonly GivenFile[],
): Promise<AddedFonts> {
  const good: GoodFile[] = [];
  const refused: string[] = [];
  let failure: Failure | undefined;
  for (const file of files) {
    const read = await readGiven(file);
    if (!read.ok) failure = read.error;
    else if (read.value === undefined) refused.push(file.name);
    else good.push({ file, about: read.value });
  }
  if (refused.length > 0) failure = { code: "FONT_NOT_TAKEN", values: { names: refused } };
  if (good.length === 0) return { ids: [], failure };
  const kept = await keepFonts(context, good);
  return { ids: kept.ids, failure: kept.failure ?? failure };
}

/** Reads a file. The value is `undefined` when it is no font, or one that the browser cannot use. */
async function readGiven(file: GivenFile): Promise<Result<GoodFile["about"] | undefined>> {
  // First only the mark: somebody may have picked a film.
  const first = await file.read(0, 4);
  if (!first.ok) return first;
  if (!isFontMark(first.value)) return { ok: true, value: undefined };
  const bytes = await file.read(0, file.size);
  return bytes.ok ? { ok: true, value: await judge(bytes.value, file.name) } : bytes;
}

async function judge(bytes: Bytes, name: string): Promise<GoodFile["about"] | undefined> {
  const [about, tried] = [await readFont(bytes, name), await tryFont(bytes)];
  if (about === undefined || tried === undefined) return undefined;
  return { ...about, hasCyrillic: about.hasCyrillic ?? tried.hasCyrillic };
}

/** Keeps the files and their records. It holds the shelf meanwhile, or an import could take a file without a record away. */
async function keepFonts(context: ModuleContext, good: readonly GoodFile[]): Promise<AddedFonts> {
  const importing = context.contextOf("shell.import");
  const shelf = await waitForShelf(importing, undefined);
  if (!shelf.ok) return { ids: [], failure: shelf.error };
  const keptFiles: string[] = [];
  const ids = new Set<string>();
  try {
    for (const { file, about } of good) {
      const kept = await context.bodyOf(storedFilesPort).keep(file);
      if (!kept.ok) return { ids: [...ids], failure: kept.error };
      const { fingerprint, bytes } = kept.value;
      keptFiles.push(fingerprint);
      const { style, weight } = about;
      const written = await writeRecord(context, about, { fingerprint, bytes, style, weight });
      if (!written.ok) return { ids: [...ids], failure: written.error };
      ids.add(written.value);
    }
    return { ids: [...ids], failure: undefined };
  } finally {
    await removeUnnamed(importing, keptFiles); // what was kept, and could not be written into a record
    await shelf.value?.release();
  }
}

/** Puts a file into the record of its family, or begins one. Returns the id of the record. */
async function writeRecord(
  { bodyOf }: ModuleContext,
  { family, hasCyrillic }: GoodFile["about"],
  file: OwnFontFile,
): Promise<Result<string>> {
  const storage = bodyOf(storagePort);
  const list = await storage.list(OWN_FONT);
  if (!list.ok) return list;
  const id = findFamily(list.value.records, family)?.id ?? file.fingerprint;
  const written = await storage.change(OWN_FONT, id, (before) => ({
    ...before,
    name: before?.name ?? family,
    files: [
      ...(before?.files ?? []).filter(({ fingerprint }) => fingerprint !== file.fingerprint),
      file,
    ],
    hasCyrillic: hasCyrillic || before?.hasCyrillic === true,
  }));
  return written.ok ? { ok: true, value: id } : written;
}

const findFamily = (
  fonts: readonly Stored<OwnFont>[],
  family: string,
): Stored<OwnFont> | undefined =>
  fonts.find(({ name }) => name.toLowerCase() === family.toLowerCase());

/** The record goes first, or it would name files that are not there. A book or another font can have the same ones. */
export async function removeFont(
  context: ModuleContext,
  font: Stored<OwnFont>,
): Promise<Result<void>> {
  const importing = context.contextOf("shell.import");
  const shelf = await waitForShelf(importing, undefined);
  if (!shelf.ok) return shelf;
  try {
    const removed = await context.bodyOf(storagePort).remove(OWN_FONT, font.id);
    if (!removed.ok) return removed;
    await removeUnnamed(
      importing,
      font.files.map(({ fingerprint }) => fingerprint),
    );
    return removed;
  } finally {
    await shelf.value?.release();
  }
}
