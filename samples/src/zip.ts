// Writes ZIP files, the wrapping of every EPUB. It is ours, and not a package, for two reasons: the same files give the same
// bytes on every computer, so a record can hold the fingerprint of a book that is not in the repository; and it writes what
// a decent program refuses, such as a size that is a lie.
//
// The form: every file with a short header before it, then a directory that repeats the headers, then where that begins.
import { constants, crc32, deflateRawSync } from "node:zlib";

/** One file of an archive, already packed. */
export interface PackedFile {
  readonly path: string;
  readonly method: "stored" | "deflated";
  /** The checksum of the unpacked file. */
  readonly checksum: number;
  /** How large the file says it is when it is unpacked. Nothing holds it to the truth. */
  readonly unpackedSize: number;
  readonly packed: Uint8Array;
}

/** Bit 11 of the flags: the names are UTF-8. */
const NAMES_IN_UTF8 = 0x0800;
/** 1 January 1980, the first day the format knows. The real day would change the bytes with every build. */
const DATE = 0x0021;
const METHODS = { stored: 0, deflated: 8 } as const;
/** The largest numbers that the fields of the plain format hold. Beyond them another format begins, ZIP64. */
const MOST_FILES = 0xffff - 1;
const MOST_BYTES = 0xffffffff - 1;

/**
 * Packs a file as every EPUB does, only not as small as it could be.
 *
 * @remarks
 * Deflate finds repeated words and then gives short codes to common letters. How well it looks for repetitions differs
 * between versions of zlib and between processors, and with it the bytes. The codes alone never differ.
 */
export function deflateFile(path: string, bytes: Uint8Array): PackedFile {
  const packed = deflateRawSync(bytes, { strategy: constants.Z_HUFFMAN_ONLY });
  return {
    path,
    method: "deflated",
    checksum: crc32(bytes),
    unpackedSize: bytes.length,
    packed,
  };
}

/** Puts a file into the archive as it is. */
export function storeFile(path: string, bytes: Uint8Array): PackedFile {
  return {
    path,
    method: "stored",
    checksum: crc32(bytes),
    unpackedSize: bytes.length,
    packed: bytes,
  };
}

/**
 * Joins packed files to an archive.
 *
 * @throws {@link RangeError} when it would need the format for archives with more than 65,534 files or 4 GB.
 */
export function writeZip(files: readonly PackedFile[]): Uint8Array<ArrayBuffer> {
  if (files.length > MOST_FILES) {
    throw new RangeError(
      `A plain ZIP holds ${String(MOST_FILES)} files, not ${String(files.length)}. Ask for fewer.`,
    );
  }
  const parts: Buffer[] = [];
  const directory: Buffer[] = [];
  let position = 0;
  for (const file of files) {
    const header = writeHeader(file);
    const part = Buffer.concat([LOCAL_SIGN, header, Buffer.from(file.path), file.packed]);
    parts.push(part);
    directory.push(writeDirectoryEntry(file, header, position));
    position += part.length;
  }
  const entries = Buffer.concat(directory);
  return new Uint8Array(
    Buffer.concat([...parts, entries, writeEnd(files.length, entries.length, position)]),
  );
}

const LOCAL_SIGN = Buffer.from("PK\u0003\u0004");
const DIRECTORY_SIGN = Buffer.from("PK\u0001\u0002");
const END_SIGN = Buffer.from("PK\u0005\u0006");
/** The version of the format that can deflate: 2.0. */
const VERSION = 20;

/** The 26 bytes that stand both before the file and in the directory. */
function writeHeader({ path, method, checksum, unpackedSize, packed }: PackedFile): Buffer {
  if (Math.max(unpackedSize, packed.length) > MOST_BYTES) {
    throw new RangeError(`A plain ZIP holds files below 4 GB. Make ${path} smaller.`);
  }
  const header = Buffer.alloc(26);
  header.writeUInt16LE(VERSION, 0);
  header.writeUInt16LE(NAMES_IN_UTF8, 2);
  header.writeUInt16LE(METHODS[method], 4);
  header.writeUInt16LE(DATE, 8); // at 6 the time, midnight
  header.writeUInt32LE(checksum, 10);
  header.writeUInt32LE(packed.length, 14);
  header.writeUInt32LE(unpackedSize, 18);
  header.writeUInt16LE(Buffer.byteLength(path), 22); // at 24 the length of further fields: none
  return header;
}

function writeDirectoryEntry({ path }: PackedFile, header: Buffer, position: number): Buffer {
  const version = Buffer.alloc(2);
  version.writeUInt16LE(VERSION);
  // The length of a comment, two fields about disks and rights, and the place of the file.
  const rest = Buffer.alloc(14);
  rest.writeUInt32LE(position, 10);
  return Buffer.concat([DIRECTORY_SIGN, version, header, rest, Buffer.from(path)]);
}

function writeEnd(count: number, directorySize: number, position: number): Buffer {
  const end = Buffer.alloc(18); // the first two fields are numbers of disks, the last is the length of a comment
  end.writeUInt16LE(count, 4);
  end.writeUInt16LE(count, 6);
  end.writeUInt32LE(directorySize, 8);
  end.writeUInt32LE(position, 12);
  return Buffer.concat([END_SIGN, end]);
}
