// Writes what stands around the files of a ZIP: a header before each, and the directory behind the last. The files themselves
// stay where they are, because a library can be larger than any memory. Whoever wants one packed packs it before.
//
// The format: PKWARE's APPNOTE.TXT 6.3.10, sections 4.3 and 4.5.3. Above 4 GB, or with 65,535 files, its larger form ZIP64
// comes in, field by field and only where a number needs it.
import type { Bytes } from "@app/core/contracts";

/** One file that goes into the ZIP. */
export interface ZipEntry {
  readonly path: string;
  /** How many bytes it has unpacked. */
  readonly size: number;
  /** The CRC-32 of its unpacked bytes, see `checksumOf`. */
  readonly checksum: number;
  /** How many bytes stand in the ZIP when it is packed in the way of `deflate-raw`. Missing for a file that stands there as it is. */
  readonly packedSize?: number | undefined;
}

/** What is written around the files. */
export interface ZipLayout {
  /** The header that stands before each file, in the order of the entries. */
  readonly headers: readonly Bytes[];
  /** What stands behind the last one. */
  readonly end: Bytes;
}

/** An entry, and where its header begins. */
interface Placed extends ZipEntry {
  readonly name: Bytes;
  readonly at: number;
}

/** Says "look into the larger field" where a number does not fit into 32 or 16 bits. */
const SEE_64 = 0xffffffff;
const SEE_64_COUNT = 0xffff;
/** The two ways in which a file stands in the ZIP: as it is, and packed. */
const STORED = 0;
const DEFLATED = 8;
/** The version of the format that a program needs: 4.5, the first with ZIP64, and 2.0 for all else. */
const VERSION_64 = 45;
const VERSION = 20;
/** Bit 11 of the flags: the names are UTF-8. */
const NAMES_IN_UTF8 = 0x0800;
/** 1 January 1980, the first day the format knows. When the backup was made stands in its own file. */
const DATE = 0x0021;
/** The number of the field that holds large numbers. */
const FIELD_64 = 0x0001;

/** Writes numbers one behind the other, the last byte of each first. */
class Writer {
  readonly #parts: Bytes[] = [];

  /** Adds a number of 2, 4 or 8 bytes. */
  number(value: number, bytes: 2 | 4 | 8): this {
    const part = new Uint8Array(bytes);
    const view = new DataView(part.buffer);
    if (bytes === 2) view.setUint16(0, value, true);
    else if (bytes === 4) view.setUint32(0, value, true);
    else view.setBigUint64(0, BigInt(value), true);
    return this.bytes(part);
  }

  bytes(part: Bytes): this {
    this.#parts.push(part);
    return this;
  }

  written(): Bytes {
    return joinBytes(this.#parts);
  }
}

/** Puts pieces of memory one behind the other. */
export function joinBytes(parts: readonly Bytes[]): Bytes {
  const all = new Uint8Array(parts.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}

/** The field with the numbers that did not fit. Without one there is no field. */
function largeField(numbers: readonly number[]): Bytes {
  if (numbers.length === 0) return new Uint8Array();
  const writer = new Writer().number(FIELD_64, 2).number(numbers.length * 8, 2);
  for (const number of numbers) writer.number(number, 8);
  return writer.written();
}

/** How many bytes of the ZIP a file takes, without its header. */
const takenBy = ({ size, packedSize }: ZipEntry): number => packedSize ?? size;

/** Whether one of its two sizes does not fit. Then both stand in the larger field, or a program could not tell which one it is. */
const needsLargeSizes = (entry: ZipEntry): boolean =>
  Math.max(entry.size, takenBy(entry)) >= SEE_64;

/** Both sizes for the larger field, the unpacked one first. */
const largeSizes = (entry: ZipEntry): readonly number[] =>
  needsLargeSizes(entry) ? [entry.size, takenBy(entry)] : [];

/** The part that a header and an entry of the directory have in common. */
function writeCommon(writer: Writer, entry: Placed, further: Bytes): Writer {
  const isLarge = needsLargeSizes(entry);
  return writer
    .number(further.length > 0 ? VERSION_64 : VERSION, 2)
    .number(NAMES_IN_UTF8, 2)
    .number(entry.packedSize === undefined ? STORED : DEFLATED, 2)
    .number(0, 2) // midnight
    .number(DATE, 2)
    .number(entry.checksum, 4)
    .number(isLarge ? SEE_64 : takenBy(entry), 4)
    .number(isLarge ? SEE_64 : entry.size, 4)
    .number(entry.name.length, 2)
    .number(further.length, 2);
}

function writeHeader(entry: Placed): Bytes {
  const further = largeField(largeSizes(entry));
  const writer = new Writer().number(0x04034b50, 4);
  return writeCommon(writer, entry, further).bytes(entry.name).bytes(further).written();
}

function writeDirectoryEntry(entry: Placed): Bytes {
  const further = largeField([...largeSizes(entry), ...(entry.at >= SEE_64 ? [entry.at] : [])]);
  const writer = new Writer().number(0x02014b50, 4).number(VERSION_64, 2);
  return writeCommon(writer, entry, further)
    .number(0, 2) // the length of a comment
    .number(0, 4) // two fields about disks and text
    .number(0, 4) // the rights
    .number(Math.min(entry.at, SEE_64), 4)
    .bytes(entry.name)
    .bytes(further)
    .written();
}

function writeEnd(count: number, directorySize: number, at: number): Bytes {
  const writer = new Writer();
  if (count >= SEE_64_COUNT || directorySize >= SEE_64 || at >= SEE_64) {
    writer
      .number(0x06064b50, 4)
      .number(44, 8) // the size of what follows
      .number(VERSION_64, 2)
      .number(VERSION_64, 2)
      .number(0, 4) // the numbers of two disks
      .number(0, 4)
      .number(count, 8)
      .number(count, 8)
      .number(directorySize, 8)
      .number(at, 8)
      .number(0x07064b50, 4) // and where that begins
      .number(0, 4)
      .number(at + directorySize, 8)
      .number(1, 4);
  }
  const shownCount = Math.min(count, SEE_64_COUNT);
  return writer
    .number(0x06054b50, 4)
    .number(0, 4)
    .number(shownCount, 2)
    .number(shownCount, 2)
    .number(Math.min(directorySize, SEE_64), 4)
    .number(Math.min(at, SEE_64), 4)
    .number(0, 2)
    .written();
}

/**
 * Lays out a ZIP. It is the first header, the first file, the second header, the second file, and so on, and then the end.
 *
 * @param entries - The files in their order. No two may have the same path.
 */
export function layOutZip(entries: readonly ZipEntry[]): ZipLayout {
  const headers: Bytes[] = [];
  const directory: Bytes[] = [];
  let at = 0;
  for (const entry of entries) {
    const placed = { ...entry, name: new TextEncoder().encode(entry.path), at };
    const header = writeHeader(placed);
    headers.push(header);
    directory.push(writeDirectoryEntry(placed));
    at += header.length + takenBy(entry);
  }
  const list = joinBytes(directory);
  return { headers, end: joinBytes([list, writeEnd(entries.length, list.length, at)]) };
}
