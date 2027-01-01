// The files in a CHM, as the archive that a ZIP is too. So everything that reads a book of HTML files can read this one.
import type { BookFile, Bytes, Result } from "@app/core/contracts";
import { type Archive, createFinder, failDamaged, failTooLarge } from "@app/engines/books";
import { CHM_LIMITS } from "./limits.ts";
import { openPackedPart, type ReadPacked } from "./open-packed-part.ts";
import { type Directory, readDirectory } from "./read-directory.ts";

/** An opened CHM. */
export interface ChmArchive extends Archive {
  /** The number of the language in which the computer spoke that made the file. */
  readonly language: number;
}

/** Opens the archive that a CHM is. The paths are those of the book, without the "/" before them. */
export async function openChm(file: BookFile): Promise<Result<ChmArchive>> {
  if (file.size > CHM_LIMITS.fileBytes) return failTooLarge(`It has ${String(file.size)} bytes.`);
  const directory = await readDirectory(file);
  if (!directory.ok) return directory;
  const { entries, language } = directory.value;
  const files = new Map(
    [...entries]
      .filter(([name, { length }]) => name.startsWith("/") && !name.endsWith("/") && length > 0)
      .map(([name, entry]) => [name.slice(1), entry]),
  );
  const paths = [...files.keys()];
  const find = createFinder(paths);
  const readPart = createPartReader(file, directory.value);
  const read: Archive["read"] = async (path, mostBytes = CHM_LIMITS.unpackedBytesOfOne) => {
    const entry = files.get(find(path) ?? "");
    if (entry === undefined) return failDamaged(`The file holds no ${path}.`);
    if (entry.length > mostBytes) {
      return failTooLarge(`${path} has ${String(entry.length)} bytes unpacked.`);
    }
    return readPart(entry.part, entry.from, entry.length);
  };
  return { ok: true, value: { paths, find, read, language } };
}

function createPartReader(
  file: BookFile,
  directory: Directory,
): (part: number, from: number, length: number) => Promise<Result<Bytes>> {
  let packed: Promise<Result<ReadPacked>> | undefined;
  return async (part, from, length) => {
    const at = directory.filesAt + from;
    if (part === 0) {
      return at + length > file.size
        ? failDamaged("A file is cut short.")
        : file.read(at, at + length);
    }
    packed ??= openPackedPart(file, directory);
    const opened = await packed;
    return opened.ok ? opened.value(from, length) : opened;
  };
}
