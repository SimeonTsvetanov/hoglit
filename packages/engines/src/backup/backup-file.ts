// The backup file. It is a ZIP that every computer opens, so what a reader has saved never depends on this app alone:
//
//   "about.json"              what the file is, when it was made, and by which version of the app
//   "records.json"            every record in its stored form, by the name of its kind
//   files/<fingerprint>     covers, fonts and, if the reader wants them, books: each as it is
import {
  type BookFile,
  type Bytes,
  type Failure,
  type Result,
  type StoredRecord,
} from "@app/core/contracts";
import { checksumOf } from "./checksum.ts";
import { joinBytes, layOutZip, type ZipEntry } from "./lay-out-zip.ts";
import { readAbout, readRecords, WHAT } from "./read-content.ts";
import { readZip } from "./read-zip.ts";

/** The form that this version of the app writes, and the newest one that it reads. A new kind of record does not change it. */
const FORM = 1;
const ABOUT = "about.json";
const RECORDS = "records.json";
const FILES = "files/";
/** So much of a file is read at once for its checksum. */
const STEP = 4_000_000;
/** The records of a hundred years of reading have less than half of it. */
const MOST_RECORD_BYTES = 400_000_000;

/** What a backup says of itself. */
export interface AboutBackup {
  /** When it was made, in milliseconds since 1970. */
  readonly madeAt: number;
  readonly appVersion: string;
}

/** The records of a backup in their stored form, by the name of their kind. Of what comes from a file nothing is certain. */
export type CopiedRecords = ReadonlyMap<string, readonly unknown[]>;

/** What goes into a backup. */
export interface BackupContent {
  readonly about: AboutBackup;
  readonly records: ReadonlyMap<string, readonly StoredRecord[]>;
  /** By fingerprint. */
  readonly files: ReadonlyMap<string, BookFile>;
}

/** A backup that is ready to be saved. */
export interface PackedBackup extends BookFile {
  /** What it is made of, in order: pieces of memory, and files that stay where they are. */
  readonly parts: readonly (Bytes | BookFile)[];
}

/** A backup that was opened. */
export interface OpenedBackup {
  readonly about: AboutBackup;
  readonly records: CopiedRecords;
  readonly files: ReadonlyMap<string, BookFile>;
}

/** How a long piece of work is followed and stopped. */
export interface Followed {
  /** Hears how many bytes are done, of how many. */
  readonly onProgress?: ((done: number, all: number) => void) | undefined;
  readonly signal?: AbortSignal | undefined;
}

/**
 * Makes a backup. Every file is read once for its checksum, which stands before it, so a large library takes a while.
 *
 * @returns The backup, which still reads its files when it is saved; or why one of them cannot be read. `undefined` after a stop.
 */
export async function packBackup(
  { about, records, files }: BackupContent,
  { onProgress, signal }: Followed = {},
): Promise<Result<PackedBackup | undefined>> {
  const contents = new Map<string, Bytes | BookFile>([
    [ABOUT, writeJson({ what: WHAT, form: FORM, ...about })],
    [RECORDS, writeJson(Object.fromEntries(records))],
    ...[...files].map(([fingerprint, file]) => [FILES + fingerprint, file] as const),
  ]);
  const all = [...files.values()].reduce((sum, { size }) => sum + size, 0);
  let done = 0;
  const entries: ZipEntry[] = [];
  for (const [path, content] of contents) {
    if (content instanceof Uint8Array) {
      entries.push({ path, size: content.length, checksum: checksumOf(content) });
      continue;
    }
    const before = done;
    const checksum = await checksumOfFile(content, {
      signal,
      onProgress: (bytes) => {
        done = before + bytes;
        onProgress?.(done, all);
      },
    });
    if (!checksum.ok) return checksum;
    if (checksum.value === undefined) return { ok: true, value: undefined };
    entries.push({ path, size: content.size, checksum: checksum.value });
  }
  const { headers, end } = layOutZip(entries);
  const parts = [...contents.values()].flatMap((content, at) => [headers[at] ?? end, content]);
  return { ok: true, value: joinParts([...parts, end]) };
}

const writeJson = (value: unknown): Bytes => new TextEncoder().encode(JSON.stringify(value));

async function checksumOfFile(
  file: BookFile,
  { onProgress, signal }: Followed,
): Promise<Result<number | undefined>> {
  let checksum = 0;
  for (let from = 0; from < file.size; from += STEP) {
    if (signal?.aborted) return { ok: true, value: undefined };
    const to = Math.min(from + STEP, file.size);
    const part = await file.read(from, to);
    if (!part.ok) return part;
    // A header that names more bytes than follow would make everything behind it unreadable.
    if (part.value.length < to - from) {
      return fail("FILE_NOT_READ", "A file is shorter than its size.");
    }
    checksum = checksumOf(part.value, checksum);
    onProgress?.(to, file.size);
  }
  return { ok: true, value: checksum };
}

/** Makes one file of the parts, for a device that writes a file piece by piece. */
function joinParts(parts: readonly (Bytes | BookFile)[]): PackedBackup {
  const sizeOf = (part: Bytes | BookFile): number =>
    part instanceof Uint8Array ? part.length : part.size;
  const size = parts.reduce((sum, part) => sum + sizeOf(part), 0);
  return {
    parts,
    size,
    read: async (from, to) => {
      const found: Bytes[] = [];
      let begin = 0;
      for (const part of parts) {
        const [first, last] = [Math.max(from - begin, 0), Math.min(to - begin, sizeOf(part))];
        begin += sizeOf(part);
        if (first >= last) continue;
        if (part instanceof Uint8Array) {
          found.push(part.subarray(first, last));
          continue;
        }
        const read = await part.read(first, last);
        if (!read.ok) return read;
        // The file was changed since its checksum was taken, and what follows would stand in the wrong place.
        if (read.value.length < last - first) {
          return fail("FILE_NOT_READ", "A file has become shorter.");
        }
        found.push(read.value);
      }
      return { ok: true, value: joinBytes(found) };
    },
  };
}

/**
 * Opens a backup. Its records are read, its files are not.
 *
 * @returns `BACKUP_UNKNOWN` for a file that is no backup of this app, `BACKUP_NEWER` when a newer version of the app has made it in another
 * form, `BACKUP_DAMAGED` when it is not whole; or why the file cannot be read.
 */
export async function openBackup(file: BookFile): Promise<Result<OpenedBackup>> {
  const first = await file.read(0, 2);
  if (!first.ok) return first;
  if (first.value[0] !== 0x50 || first.value[1] !== 0x4b) {
    return fail("BACKUP_UNKNOWN", "It is no ZIP.");
  }
  const zip = await readZip(file);
  if (!zip.ok) return zip;
  const aboutFile = zip.value.get(ABOUT);
  if (aboutFile === undefined) return fail("BACKUP_UNKNOWN", `It has no ${ABOUT}.`);
  const about = await readJson(aboutFile, readAbout);
  if (!about.ok) {
    return about.error.code === "BACKUP_DAMAGED"
      ? fail("BACKUP_UNKNOWN", about.error.cause)
      : about;
  }
  const { form, madeAt, appVersion } = about.value;
  if (form > FORM) return fail("BACKUP_NEWER", `Its form is ${String(form)}.`);
  const recordsFile = zip.value.get(RECORDS);
  if (recordsFile === undefined) return fail("BACKUP_DAMAGED", `It has no ${RECORDS}.`);
  const records = await readJson(recordsFile, readRecords);
  if (!records.ok) return records;
  const files = [...zip.value].filter(([path]) => path.startsWith(FILES));
  return {
    ok: true,
    value: {
      about: { madeAt, appVersion },
      records: records.value,
      files: new Map(files.map(([path, one]) => [path.slice(FILES.length), one])),
    },
  };
}

async function readJson<Value>(
  file: BookFile,
  check: (value: unknown) => Value | undefined,
): Promise<Result<Value>> {
  if (file.size > MOST_RECORD_BYTES) return fail("BACKUP_DAMAGED", "The records are too large.");
  const read = await file.read(0, file.size);
  if (!read.ok) return read;
  try {
    const value = check(JSON.parse(new TextDecoder().decode(read.value)));
    return value === undefined
      ? fail("BACKUP_DAMAGED", "It says something else than a backup does.")
      : { ok: true, value };
  } catch (cause: unknown) {
    return fail("BACKUP_DAMAGED", cause);
  }
}

function fail(
  code: "BACKUP_UNKNOWN" | "BACKUP_DAMAGED" | "BACKUP_NEWER" | "FILE_NOT_READ",
  cause: unknown,
): { readonly ok: false; readonly error: Failure } {
  return { ok: false, error: { code, cause } };
}
