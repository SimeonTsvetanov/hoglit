// Reads the ZIP of a backup: first the list of its files, and each file only when somebody asks for a part of it. A library in it
// can be larger than any memory. The zip package reads the list; the files are taken from where they lie.
import type { BookFile, Bytes, Failure, Result } from "@app/core/contracts";
import { type FileEntry, Reader, ZipReader } from "@zip.js/zip.js/lib/zip-core-custom.js";

/** Far above any library: each book has two or three files. */
const MOST_FILES = 500_000;
/** The list of so many files. More is asked for only by a file that is broken, or made to fill the memory. */
const LONGEST_PART = 200_000_000;
/** What stands before every file, without its name. */
const HEADER_BYTES = 30;
/** In a header: where the lengths of the name and of the further fields stand. */
const NAME_LENGTH_AT = 26;
const FURTHER_LENGTH_AT = 28;

/** As in engine.epub: the policy of the app lets no page start a worker from memory. */
const READER_OPTIONS = {
  useWebWorkers: false,
  strictness: "tolerant",
  maxAppendedDataSize: 65_535,
} as const;

/** Carries a failure of the file through the zip package, which knows only thrown errors. */
class UnreadableFile extends Error {
  readonly failure: Failure;

  constructor(failure: Failure) {
    super(`The backup cannot be read: ${failure.code}.`);
    this.failure = failure;
  }
}

/** Lets the zip package read a file part by part. */
class PartReader extends Reader<BookFile> {
  readonly #file: BookFile;

  constructor(file: BookFile) {
    super(file);
    this.#file = file;
    this.size = file.size;
  }

  override async readUint8Array(from: number, length: number): Promise<Bytes> {
    if (length > LONGEST_PART) throw new Error("The list of the files is too long.");
    const part = await this.#file.read(from, Math.min(from + length, this.size));
    if (!part.ok) throw new UnreadableFile(part.error);
    return part.value;
  }
}

const damaged = (cause: unknown): { readonly ok: false; readonly error: Failure } => ({
  ok: false,
  error: { code: "BACKUP_DAMAGED", cause },
});

/** A file that lies in the ZIP as it is. Where its bytes begin is known only once its header is read. */
function storedFile(zip: BookFile, { offset, uncompressedSize: size }: FileEntry): BookFile {
  let start: number | undefined;
  return {
    size,
    read: async (from, to) => {
      if (start === undefined) {
        const header = await zip.read(offset, offset + HEADER_BYTES);
        if (!header.ok) return header;
        if (header.value.length < HEADER_BYTES) return damaged("The file ends early.");
        const { buffer, byteOffset } = header.value;
        const numbers = new DataView(buffer, byteOffset, HEADER_BYTES);
        start =
          offset +
          HEADER_BYTES +
          numbers.getUint16(NAME_LENGTH_AT, true) +
          numbers.getUint16(FURTHER_LENGTH_AT, true);
      }
      return zip.read(start + Math.min(from, size), start + Math.min(to, size));
    },
  };
}

/**
 * Lists the files of a ZIP by their paths.
 *
 * @returns `BACKUP_DAMAGED` for a file that is no ZIP or not whole, and for one whose files are packed or locked: ours are not, so another
 * program has written it. Or why the file cannot be read.
 */
export async function readZip(zip: BookFile): Promise<Result<ReadonlyMap<string, BookFile>>> {
  const files = new Map<string, BookFile>();
  try {
    const reader = new ZipReader(new PartReader(zip), READER_OPTIONS);
    for await (const entry of reader.getEntriesGenerator()) {
      if (entry.directory) continue;
      if (files.size >= MOST_FILES) return damaged("It holds too many files.");
      if (entry.encrypted) return damaged("It asks for a password.");
      if (entry.compressedSize !== entry.uncompressedSize || entry.compressionMethod !== 0) {
        return damaged("Another program has packed its files.");
      }
      files.set(entry.filename, storedFile(zip, entry));
    }
  } catch (cause: unknown) {
    return cause instanceof UnreadableFile ? { ok: false, error: cause.failure } : damaged(cause);
  }
  return { ok: true, value: files };
}
