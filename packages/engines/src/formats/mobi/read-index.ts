// A list in a MOBI, called INDX: that of the contents, and in a new book those of the files and their parts. Each line has a name and
// values by number, and the first record of the list says how they are packed.
import type { Bytes, Result } from "@app/core/contracts";
import { failDamaged, failTooLarge } from "@app/engines/books";
import { MOBI_LIMITS } from "./limits.ts";
import { NONE, numberAt, openNumberAt } from "./numbers.ts";
import { textAt } from "./read-header.ts";
import type { Records } from "./records.ts";

/** One line of a list. */
export interface IndexLine {
  readonly name: string;
  /** Returns a value by its number, or `undefined` when the line has none. */
  readonly valueOf: (tag: number, place?: number) => number | undefined;
}

/** A list, and the texts that its lines name by their places. */
export interface Index {
  readonly lines: readonly IndexLine[];
  readonly textAt: (place: number | undefined) => string;
}

/** How a kind of value stands in a line: which bits of the first bytes say how often it is there. */
interface Tag {
  readonly number: number;
  /** Of how many numbers one value is made. */
  readonly width: number;
  readonly mask: number;
  /** Which of the first bytes it is. */
  readonly byte: number;
}

/** The room that a list of texts has in the numbers of their places, however short its record is. */
const TEXTS_ROOM = 0x10000;

/** Reads a list that begins at a record. */
export async function readIndex(
  records: Records,
  at: number,
  encoding: string,
): Promise<Result<Index>> {
  const head = await records.read(at);
  if (!head.ok) return head;
  if (textAt(head.value, 0, 4) !== "INDX") return failDamaged(`Record ${String(at)} is no list.`);
  const [parts, textParts] = [numberAt(head.value, 24), numberAt(head.value, 52)];
  const read = await records.readAll(at + 1, at + 1 + parts + (textParts === NONE ? 0 : textParts));
  if (!read.ok) return read;
  const { tags, byteCount } = readTags(head.value.subarray(numberAt(head.value, 4)));
  const lines: IndexLine[] = [];
  for (const part of read.value.slice(0, parts)) {
    const begins = numberAt(part, 20) + 4;
    const count = Math.min(numberAt(part, 24), part.length);
    if (lines.length + count > MOBI_LIMITS.lineCount) return failTooLarge("A list is too long.");
    for (let index = 0; index < count; index += 1) {
      lines.push(readLine(part.subarray(numberAt(part, begins + index * 2, 2)), tags, byteCount));
    }
  }
  const texts = readTexts(read.value.slice(parts), encoding);
  return { ok: true, value: { lines, textAt: (place) => texts.get(place ?? NONE) ?? "" } };
}

/** Reads what the values of a line are. A line with the last field set ends the bits of one byte. */
function readTags(table: Bytes): { readonly tags: readonly Tag[]; readonly byteCount: number } {
  const tags: Tag[] = [];
  let byte = 0;
  const end = Math.min(numberAt(table, 4), table.length);
  for (let at = 12; at + 4 <= end; at += 4) {
    const [number = 0, width = 0, mask = 0, isEnd = 0] = table.subarray(at, at + 4);
    if (isEnd === 1) byte += 1;
    else tags.push({ number, width, mask, byte });
  }
  return { tags, byteCount: numberAt(table, 8) };
}

function readLine(line: Bytes, tags: readonly Tag[], byteCount: number): IndexLine {
  const nameEnd = 1 + (line[0] ?? 0);
  let at = nameEnd + byteCount;
  const next = (): number => {
    const { value, end } = openNumberAt(line, at);
    at = end;
    return value;
  };
  // How often each value is there stands in front of all values, so there are two rounds.
  const counts = tags.map((tag) => {
    const bits = (line[nameEnd + tag.byte] ?? 0) & tag.mask;
    // All bits set in a field of several mean that a number of bytes follows.
    const isInBytes = bits === tag.mask && !isOneBit(tag.mask);
    return { tag, isInBytes, count: isInBytes ? next() : bits / lowestBit(tag.mask) };
  });
  const values = new Map<number, readonly number[]>();
  for (const { tag, isInBytes, count } of counts) {
    const found: number[] = [];
    const end = at + count;
    while (at < line.length && (isInBytes ? at < end : found.length < count * tag.width)) {
      found.push(next());
    }
    values.set(tag.number, found);
  }
  return {
    name: textAt(line, 1, nameEnd - 1),
    valueOf: (tag, place = 0) => values.get(tag)?.[place],
  };
}

const lowestBit = (mask: number): number => mask & -mask || 1;
const isOneBit = (mask: number): boolean => lowestBit(mask) === mask;

/** Reads the texts, each by its place. */
function readTexts(parts: readonly Bytes[], encoding: string): ReadonlyMap<number, string> {
  const decoder = new TextDecoder(encoding);
  const texts = new Map<number, string>();
  for (const [number, part] of parts.entries()) {
    let at = 0;
    while (at < part.length) {
      const { value, end } = openNumberAt(part, at);
      texts.set(number * TEXTS_ROOM + at, decoder.decode(part.subarray(end, end + value)));
      at = end + value;
    }
  }
  return texts;
}
