// The first record of a book: how its text is packed, where its lists stand, and what it says of itself.
import type { Bytes } from "@app/core/contracts";
import { NONE, numberAt } from "./numbers.ts";

/** What the first record says. A place is the number of a record, or {@link NONE}. */
export interface MobiHeader {
  /** 1: not at all, 2: as on the Palm, 17480: with the tables of `unpack-huffman.ts`. */
  readonly packing: number;
  /** How many records of text follow. */
  readonly textCount: number;
  /** Whether only the seller can open it. */
  readonly isLocked: boolean;
  /** Up to 6 for the old books, 8 for those that Amazon calls KF8 or AZW3. */
  readonly version: number;
  /** For a `TextDecoder`. */
  readonly encoding: string;
  /** The language and the country, as Windows counts them. */
  readonly locale: number;
  readonly title: Bytes;
  /** The first record behind the text that can be a picture. */
  readonly firstPicture: number;
  readonly huffman: { readonly first: number; readonly count: number };
  /** What stands behind the text in each of its records and is none, one bit for each kind. */
  readonly trailing: number;
  readonly contents: number;
  /** What the author, the seller and so on are, by the numbers of `DETAIL`. One can be there more than once. */
  readonly details: ReadonlyMap<number, readonly Bytes[]>;
  /** The lists that only a book of version 8 has. */
  readonly flows: number;
  readonly fragments: number;
  readonly skeletons: number;
}

/** The numbers of the details that somebody reads here. */
export const DETAIL = {
  author: 100,
  /** The record where a second book begins in the same file, the one for new devices. */
  secondBook: 121,
  cover: 201,
  smallCover: 202,
  title: 503,
  language: 524,
} as const;

/** The header behind the 16 bytes about the text. */
const MOBI = 16;

/** Reads the first record of a book, or returns `undefined` when it is none. */
export function readHeader(record: Bytes): MobiHeader | undefined {
  if (textAt(record, MOBI, 4) !== "MOBI") return undefined;
  const end = MOBI + numberAt(record, MOBI + 4);
  /** An older header is shorter, and behind it stands something else. */
  const fieldAt = (at: number): number => (at + 4 > end ? NONE : numberAt(record, at));
  const titleAt = fieldAt(84);
  const version = fieldAt(36);
  const onlyNew = (at: number): number => (version >= 8 ? fieldAt(at) : NONE);
  const trailing = fieldAt(240);
  return {
    packing: numberAt(record, 0, 2),
    textCount: numberAt(record, 8, 2),
    isLocked: numberAt(record, 12, 2) !== 0,
    version,
    encoding: fieldAt(28) === 65001 ? "utf-8" : "windows-1252",
    locale: fieldAt(92),
    title: record.subarray(titleAt, titleAt + fieldAt(88)),
    firstPicture: fieldAt(108),
    huffman: { first: fieldAt(112), count: fieldAt(116) },
    trailing: trailing === NONE ? 0 : trailing,
    contents: fieldAt(244),
    details: (fieldAt(128) & 0x40) === 0 ? new Map() : readDetails(record.subarray(end)),
    flows: onlyNew(192),
    fragments: onlyNew(248),
    skeletons: onlyNew(252),
  };
}

/** Reads the list of the details: a number, a length and the bytes of each. */
function readDetails(list: Bytes): ReadonlyMap<number, readonly Bytes[]> {
  const details = new Map<number, Bytes[]>();
  if (textAt(list, 0, 4) !== "EXTH") return details;
  const count = numberAt(list, 8);
  let at = 12;
  for (let index = 0; index < count && at + 8 <= list.length; index += 1) {
    const length = Math.max(numberAt(list, at + 4), 8);
    const number = numberAt(list, at);
    details.set(number, [...(details.get(number) ?? []), list.subarray(at + 8, at + length)]);
    at += length;
  }
  return details;
}

/** Returns bytes as letters, to compare them with the marks of the format. */
export function textAt(bytes: Bytes, at: number, length: number): string {
  return new TextDecoder("windows-1252").decode(bytes.subarray(at, at + length));
}

/** Returns the first number that stands under a detail, or {@link NONE}. */
export function numberOf({ details }: MobiHeader, detail: number): number {
  const [bytes] = details.get(detail) ?? [];
  return bytes === undefined ? NONE : numberAt(bytes, 0);
}
