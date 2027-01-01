// The ZIP that a book is, opened within limits: first only its list of files, then one file at a time. This is the only
// file that knows the zip package. Of that it takes the part without an unpacker: every browser we support unpacks
// "deflate", and the standard of EPUB allows nothing else but files that are not packed at all.
import type { BookFile, Bytes, Failure, Result } from "@app/core/contracts";
import { type FileEntry, Reader, ZipReader } from "@zip.js/zip.js/lib/zip-core-custom.js";
import { failDamaged, failLocked, failTooLarge } from "../failures.ts";
import { ARCHIVE_LIMITS, type ArchiveLimits } from "./limits.ts";
import { loosenPath } from "./paths.ts";

/** The files in an opened ZIP. Nothing unpacked is kept. */
export interface Archive {
  /** The paths of all files in it, in the order of its list. */
  readonly paths: readonly string[];
  /**
   * Returns the path of a file as the archive writes it, or `undefined` when it has none there. A file is also found by a path
   * in other capitals and the like (`loosenPath`): many books were made where these make no difference.
   */
  readonly find: (path: string) => string | undefined;
  /**
   * Unpacks one file, by any path that finds it. One that is missing, or holds more than the list says, is damage. One that has
   * more than `mostBytes` by the list is too large, and is not unpacked.
   */
  readonly read: (path: string, mostBytes?: number) => Promise<Result<Bytes>>;
}

const READER_OPTIONS = {
  // The policy of the app lets no page start a worker from memory, and the reader would try.
  useWebWorkers: false,
  // Paths that lead out of the archive are allowed, because nothing is ever written to a disk: a path is only a name to
  // look up. And something after the end of the archive, which some shops add, is no reason to refuse a book.
  strictness: "tolerant",
  // But not more than 64 KB of it. Without a bound the zip package looks for the end of an unfinished download by reading
  // the whole file in one piece, and the book would seem to have too large a list instead of being damaged.
  maxAppendedDataSize: 65_535,
} as const;

/** Carries the failure of the book's file through the zip package, which knows only thrown errors. */
class UnreadableFile extends Error {
  readonly failure: Failure;

  constructor(failure: Failure) {
    super(`The file of the book cannot be read: ${failure.code}.`);
    this.failure = failure;
  }
}

/** Lets the zip package read a book part by part. Only the list of files can be a large part. */
class PartReader extends Reader<BookFile> {
  readonly #file: BookFile;
  readonly #mostBytes: number;

  constructor(file: BookFile, mostBytes: number) {
    super(file);
    this.#file = file;
    this.#mostBytes = mostBytes;
    this.size = file.size;
  }

  override async readUint8Array(from: number, length: number): Promise<Bytes> {
    const part =
      length > this.#mostBytes
        ? failTooLarge(`The list of its files has ${String(length)} bytes.`)
        : await this.#file.read(from, Math.min(from + length, this.size));
    if (!part.ok) throw new UnreadableFile(part.error);
    return part.value;
  }
}

/**
 * Reads the list of files in a ZIP, and refuses one that is too large before anything is unpacked.
 *
 * @param file - Read now, and again for each file that is asked for.
 * @param limits - Those of the app. A test may give smaller ones.
 */
export async function openArchive(
  file: BookFile,
  limits: ArchiveLimits = ARCHIVE_LIMITS,
): Promise<Result<Archive>> {
  if (file.size > limits.fileBytes) return failTooLarge(`The file has ${String(file.size)} bytes.`);
  const files = new Map<string, FileEntry>();
  let fileCount = 0; // not the size of `files`: a list can name the same file a million times
  let unpackedBytes = 0;
  try {
    const zip = new ZipReader(new PartReader(file, limits.listBytes), READER_OPTIONS);
    // One entry at a time: the zip package makes each only when it is asked for, so a long list is left at the limit.
    for await (const entry of zip.getEntriesGenerator()) {
      fileCount += 1;
      // Asked before a folder is passed over, because a list can be long with folders alone.
      if (fileCount > limits.fileCount) {
        return failTooLarge(`It holds more than ${String(limits.fileCount)} files.`);
      }
      if (entry.directory) continue;
      files.set(entry.filename, entry);
      unpackedBytes += entry.uncompressedSize;
      if (entry.encrypted) return failLocked(`${entry.filename} asks for a password.`);
      const excess = findExcess(limits, entry, unpackedBytes);
      if (excess !== undefined) return failTooLarge(excess);
    }
  } catch (cause) {
    return failWith(cause);
  }
  const paths = [...files.keys()];
  const find = createFinder(paths);
  return {
    ok: true,
    value: {
      paths,
      find,
      read: async (path, mostBytes = limits.unpackedBytesOfOne) => {
        const entry = files.get(find(path) ?? "");
        if (entry === undefined) return failDamaged(`The archive holds no ${path}.`);
        const { uncompressedSize } = entry;
        if (uncompressedSize > mostBytes) return failTooLarge(sayLarge(path, uncompressedSize));
        return unpack(entry);
      },
    },
  };
}

/** Makes what finds a file among some paths, also by one in other capitals. */
export function createFinder(paths: readonly string[]): Archive["find"] {
  const exact = new Set(paths);
  // The first of two that differ only in their capitals wins, so it is put in last.
  const loose = new Map(paths.toReversed().map((path) => [loosenPath(path), path]));
  return (path) => (exact.has(path) ? path : loose.get(loosenPath(path)));
}

/** Says which limit for unpacked bytes is passed, if one is, by this file or by all up to it together. */
function findExcess(
  limits: ArchiveLimits,
  { filename, uncompressedSize }: FileEntry,
  unpackedBytes: number,
): string | undefined {
  if (uncompressedSize > limits.unpackedBytesOfOne) return sayLarge(filename, uncompressedSize);
  if (unpackedBytes > limits.unpackedBytes) {
    return `Its files have more than ${String(limits.unpackedBytes)} bytes unpacked.`;
  }
  return undefined;
}

function sayLarge(path: string, unpackedBytes: number): string {
  return `${path} has ${String(unpackedBytes)} bytes unpacked.`;
}

/**
 * Unpacks a file. The zip package stops as soon as more comes out than the list says, and what the list says is within the
 * limits: so no file unpacks to more than they allow, honest or not.
 */
async function unpack(entry: FileEntry): Promise<Result<Bytes>> {
  try {
    return { ok: true, value: new Uint8Array(await entry.arrayBuffer()) };
  } catch (cause) {
    return failWith(cause);
  }
}

/** Tells a file that cannot be reached from one that is wrong inside. */
function failWith(cause: unknown): Result<never> {
  return cause instanceof UnreadableFile ? { ok: false, error: cause.failure } : failDamaged(cause);
}
