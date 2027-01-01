// The list of files in a CHM. The file begins with a header, which says where the list is and where the files begin. The list is cut into
// pieces of the same length, and only those with the mark "PMGL" hold names; the others are an index, which a list read whole needs no more.
import type { BookFile, Bytes, Result } from "@app/core/contracts";
import { failDamaged, failTooLarge, u32 } from "@app/engines/books";
import { CHM_LIMITS } from "./limits.ts";

/** Where a file is. */
export interface ChmEntry {
  /** 0 is the part as it is, and 1 the part that is packed. */
  readonly part: number;
  /** Counted from the beginning of its part, unpacked. */
  readonly from: number;
  readonly length: number;
}

/** What the header and the list say. */
export interface Directory {
  /** By their names. A file of the book begins with "/"; the others are those of the format. */
  readonly entries: ReadonlyMap<string, ChmEntry>;
  /** Where the part that is not packed begins. */
  readonly filesAt: number;
  /** The number of the language in which the computer spoke that made the file. */
  readonly language: number;
}

const HEADER_LENGTH = 0x60;
/** What stands before the pieces of the list. */
const LIST_HEADER_LENGTH = 0x54;
/** What stands before the names in a piece. */
const PIECE_HEADER_LENGTH = 20;

/** Reads the list of files. */
export async function readDirectory(file: BookFile): Promise<Result<Directory>> {
  const read = await file.read(0, HEADER_LENGTH);
  if (!read.ok) return read;
  const header = read.value;
  const listAt = u64(header, 0x48);
  const listLength = u64(header, 0x50);
  if (listLength > CHM_LIMITS.listBytes) {
    return failTooLarge(`The list of its files has ${String(listLength)} bytes.`);
  }
  if (listAt + listLength > file.size) return failDamaged("The list of its files is cut short.");
  const list = await file.read(listAt, listAt + listLength);
  if (!list.ok) return list;
  const entries = readList(list.value);
  if (!entries.ok) return entries;
  // The second version of the format had no place for this number: there the files begin behind the list.
  const filesAt = u32(header, 4) < 3 ? listAt + listLength : u64(header, 0x58);
  return { ok: true, value: { entries: entries.value, filesAt, language: u32(header, 0x14) } };
}

function readList(list: Bytes): Result<ReadonlyMap<string, ChmEntry>> {
  const pieceLength = u32(list, 0x10);
  const entries = new Map<string, ChmEntry>();
  if (pieceLength <= PIECE_HEADER_LENGTH) {
    return failDamaged("The list of its files has no pieces.");
  }
  for (let at = LIST_HEADER_LENGTH; at + pieceLength <= list.length; at += pieceLength) {
    const piece = list.subarray(at, at + pieceLength);
    if (new TextDecoder().decode(piece.subarray(0, 4)) !== "PMGL") continue;
    // What is left free at the end of a piece holds its own small index.
    const names = piece.subarray(PIECE_HEADER_LENGTH, Math.max(0, pieceLength - u32(piece, 4)));
    if (!readNames(names, entries)) {
      return failDamaged("A name in the list of its files is broken.");
    }
    if (entries.size > CHM_LIMITS.fileCount) {
      return failTooLarge(`It holds more than ${String(CHM_LIMITS.fileCount)} files.`);
    }
  }
  return { ok: true, value: entries };
}

/** Adds the names of a piece. Returns whether all of them could be read. */
function readNames(names: Bytes, entries: Map<string, ChmEntry>): boolean {
  const number = createNumberReader(names);
  while (number.at < names.length) {
    const length = number.next();
    const name = names.subarray(number.at, number.at + length);
    number.at += length;
    const [part, from, size] = [number.next(), number.next(), number.next()];
    if (number.at > names.length || !Number.isSafeInteger(from + size)) return false;
    entries.set(new TextDecoder().decode(name), { part, from, length: size });
  }
  return true;
}

/** Reads the numbers of the list: seven bits in a byte, the highest first, and the eighth bit says that another byte follows. */
function createNumberReader(bytes: Bytes): { at: number; readonly next: () => number } {
  const reader = {
    at: 0,
    next: () => {
      let value = 0;
      for (;;) {
        const byte = bytes[reader.at] ?? 0;
        reader.at += 1;
        value = value * 128 + (byte & 0x7f);
        if (byte < 0x80) return value;
      }
    },
  };
  return reader;
}

/** Returns the number in eight bytes. None of an honest file comes near the numbers that JavaScript cannot tell apart. */
export const u64 = (bytes: Bytes, at: number): number =>
  u32(bytes, at) + u32(bytes, at + 4) * 0x1_00_00_00_00;
