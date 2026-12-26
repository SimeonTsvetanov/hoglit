// The second packing of MOBI, which makes a book a third smaller: frequent parts of the text stand in a dictionary, and the text is a
// row of their numbers, the most frequent ones with the fewest bits. The parts of the dictionary can be packed in the same way.
import type { Bytes, Result } from "@app/core/contracts";
import { failDamaged } from "@app/engines/books";
import { joinBytes, numberAt } from "./numbers.ts";
import { textAt } from "./read-header.ts";
import type { Records } from "./records.ts";

/** Unpacks one piece of the text, or returns `undefined` when it is broken. */
export type Unpack = (packed: Bytes) => Bytes | undefined;

/** What says how long a number is, and which one it is. */
interface CodeTables {
  /** By the first eight bits: the length, whether that is the whole length, and the largest number of it. */
  readonly byBeginning: readonly { length: number; isWhole: boolean; largest: number }[];
  /** By the length: the smallest bits of a number that long, and the largest number. */
  readonly byLength: readonly { smallest: number; largest: number }[];
}

/** A part of the dictionary. */
interface Phrase {
  readonly bytes: Bytes;
  readonly isPacked: boolean;
}

/** Reads the tables and the dictionary, which have records of their own. */
export async function openHuffman(
  records: Records,
  place: { readonly first: number; readonly count: number },
  limit: number,
): Promise<Result<Unpack>> {
  const read = await records.readAll(place.first, place.first + place.count);
  if (!read.ok) return read;
  const [head, ...lists] = read.value;
  if (head === undefined || textAt(head, 0, 4) !== "HUFF") {
    return failDamaged("The tables of its packing are not there.");
  }
  const phrases: Phrase[] = [];
  for (const list of lists) phrases.push(...readPhrases(list, phrases.length));
  return { ok: true, value: createUnpacker(readTables(head), phrases, limit) };
}

function readTables(head: Bytes): CodeTables {
  const [first, second] = [numberAt(head, 8), numberAt(head, 12)];
  return {
    byBeginning: Array.from({ length: 256 }, (_, index) => {
      const line = numberAt(head, first + index * 4);
      return { length: line & 0x1f, isWhole: (line & 0x80) !== 0, largest: line >>> 8 };
    }),
    byLength: Array.from({ length: 33 }, (_, length) => {
      const at = second + (length - 1) * 8;
      return { smallest: numberAt(head, at), largest: numberAt(head, at + 4) };
    }),
  };
}

/** @param before - How many phrases the lists before this one have. */
function readPhrases(list: Bytes, before: number): Phrase[] {
  if (textAt(list, 0, 4) !== "CDIC") return [];
  const begin = numberAt(list, 4);
  // The first number counts the phrases of all lists, the second says for how many each has room.
  const count = Math.min(2 ** (numberAt(list, 12) & 31), numberAt(list, 8) - before, list.length);
  return Array.from({ length: Math.max(count, 0) }, (_, index) => {
    const at = begin + numberAt(list, begin + index * 2, 2);
    const head = numberAt(list, at, 2);
    const bytes = list.subarray(at + 2, at + 2 + (head & 0x7fff));
    return { bytes, isPacked: (head & 0x8000) === 0 };
  });
}

function createUnpacker(tables: CodeTables, phrases: Phrase[], limit: number): Unpack {
  /** Those that are being unpacked now. A phrase inside itself would never end. */
  const open = new Set<number>();
  const unpackPhrase = (number: number): Bytes | undefined => {
    const phrase = phrases[number];
    if (phrase === undefined || open.has(number)) return undefined;
    if (!phrase.isPacked) return phrase.bytes;
    if (open.size > 64) return undefined;
    open.add(number);
    const bytes = unpack(phrase.bytes);
    open.delete(number);
    // Unpacked once, however often the text has it.
    if (bytes !== undefined) phrases[number] = { bytes, isPacked: false };
    return bytes;
  };
  const unpack: Unpack = (packed) => {
    const parts: Bytes[] = [];
    let size = 0;
    let bit = 0;
    while (bit < packed.length * 8) {
      const code = findCode(bitsAt(packed, bit), tables);
      if (code === undefined) return undefined;
      bit += code.length;
      if (bit > packed.length * 8) break; // The last byte is filled up with bits that mean nothing.
      const phrase = unpackPhrase(code.number);
      size += phrase?.length ?? 0;
      if (phrase === undefined || size > limit) return undefined;
      parts.push(phrase);
    }
    return joinBytes(parts);
  };
  return unpack;
}

/** Returns the 32 bits from a place on, with zeros behind the end. */
function bitsAt(bytes: Bytes, bit: number): number {
  const at = bit >>> 3;
  let bits = 0;
  for (let next = at; next < at + 4; next += 1) bits = (bits << 8) | (bytes[next] ?? 0);
  const shift = bit & 7;
  return shift === 0
    ? bits >>> 0
    : ((bits << shift) | ((bytes[at + 4] ?? 0) >>> (8 - shift))) >>> 0;
}

/** Finds the number that the next bits begin with. */
function findCode(
  bits: number,
  { byBeginning, byLength }: CodeTables,
): { readonly length: number; readonly number: number } | undefined {
  const begun = byBeginning[bits >>> 24];
  if (begun === undefined || begun.length === 0) return undefined;
  let { length, largest } = begun;
  if (!begun.isWhole) {
    while (length <= 32 && bits >>> (32 - length) < (byLength[length]?.smallest ?? 0)) length += 1;
    const found = byLength[length];
    if (found === undefined) return undefined;
    ({ largest } = found);
  }
  return { length, number: largest - (bits >>> (32 - length)) };
}
