// The list of the parts of a book: its pages, what several of them have in common, and small pictures of pages, which nobody needs here.
import { type Bytes, charactersOf } from "@app/core/contracts";
import { unpackBzz } from "../coder/unpack-bzz.ts";
import { MOST_BYTES_OF_LIST } from "../limits.ts";
import { b16, b32 } from "./large-numbers.ts";

/** A part of the file. */
export interface Part {
  /** What other parts and the contents call it. */
  readonly names: readonly string[];
  readonly isPage: boolean;
  /** Where it lies in the file. */
  readonly from: number;
  readonly to: number;
}

/** In the first byte: the parts lie in this file, and not in files of their own. */
const IS_WHOLE = 0x80;
/** In the byte of a part: what it is, and that a name and a title stand behind its first name. */
const [KIND, PAGE, HAS_NAME, HAS_TITLE] = [0x3f, 1, 0x80, 0x40];

/** Says whether the pages lie in files of their own, which nobody has given the app. */
export const isSpread = (directory: Bytes): boolean => ((directory[0] ?? 0) & IS_WHOLE) === 0;

/** Reads the list. Returns `undefined` when it is broken. */
export function readDirectory(directory: Bytes, fileSize: number): readonly Part[] | undefined {
  const count = b16(directory, 1);
  const begin = 3 + count * 4;
  const list = unpackBzz(directory.subarray(begin), MOST_BYTES_OF_LIST);
  if (list === undefined) return undefined;
  const places = Array.from({ length: count }, (_, part) => b32(directory, 3 + part * 4));
  const kinds = list.subarray(count * 3, count * 4);
  if (kinds.length < count) return undefined;
  const names = new TextDecoder().decode(list.subarray(count * 4)).split("\0");
  // The list says how long a part is, but not of one above 16 MB. It ends where the next one begins.
  const ends = [...places, fileSize].sort((one, other) => one - other);
  const endAfter = new Map(ends.map((place, index) => [place, ends[index + 1] ?? fileSize]));
  let at = 0;
  return places.map((from, part) => {
    const kind = kinds[part] ?? 0;
    const own = 1 + ((kind & HAS_NAME) === 0 ? 0 : 1) + ((kind & HAS_TITLE) === 0 ? 0 : 1);
    at += own;
    return {
      names: names.slice(at - own, at),
      isPage: (kind & KIND) === PAGE,
      from,
      to: Math.min(endAfter.get(from) ?? fileSize, fileSize),
    };
  });
}

/** Returns the name that a chunk holds. */
export const nameIn = (bytes: Bytes): string => charactersOf(bytes).replace(/[\0\s]+$/, "");
