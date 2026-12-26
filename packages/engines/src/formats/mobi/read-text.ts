// The whole text of a book. It stands in pieces of 4 KB, each packed by itself, and only all pieces together tell where a chapter
// begins. A text is small beside its pictures, so it is unpacked once and stays in memory while the book is open.
import type { Bytes, Result } from "@app/core/contracts";
import { failDamaged, failTooLarge } from "@app/engines/books";
import { MOBI_LIMITS } from "./limits.ts";
import { joinBytes } from "./numbers.ts";
import type { MobiHeader } from "./read-header.ts";
import type { Records } from "./records.ts";
import { openHuffman, type Unpack } from "./unpack-huffman.ts";
import { unpackPalm } from "./unpack-palm.ts";

/** Reads and unpacks the text. */
export async function readText(records: Records, header: MobiHeader): Promise<Result<Bytes>> {
  const unpack = await chooseUnpacker(records, header);
  if (!unpack.ok) return unpack;
  const packed = await records.readAll(1, 1 + header.textCount);
  if (!packed.ok) return packed;
  const pieces: Bytes[] = [];
  let size = 0;
  for (const record of packed.value) {
    const piece = unpack.value(cutTrailing(record, header.trailing));
    if (piece === undefined) return failDamaged("A piece of its text cannot be unpacked.");
    size += piece.length;
    if (size > MOBI_LIMITS.textBytes) return failTooLarge("Its text is too long.");
    pieces.push(piece);
  }
  return { ok: true, value: joinBytes(pieces) };
}

async function chooseUnpacker(
  records: Records,
  { packing, huffman }: MobiHeader,
): Promise<Result<Unpack>> {
  const limit = MOBI_LIMITS.pieceBytes;
  if (packing === 1) return { ok: true, value: (piece) => piece };
  if (packing === 2) return { ok: true, value: (piece) => unpackPalm(piece, limit) };
  if (packing === 17480) return openHuffman(records, huffman, limit);
  return failDamaged(`Nobody knows its packing ${String(packing)}.`);
}

/**
 * Takes away what stands behind the text in a record. The first bit of `kinds` stands for the rest of a letter that the next piece
 * has as a whole, each other bit for a list whose length is written at its end.
 */
function cutTrailing(record: Bytes, kinds: number): Bytes {
  let text = record;
  for (let left = kinds >>> 1; left > 0; left >>>= 1) {
    if ((left & 1) === 1) text = text.subarray(0, Math.max(text.length - lengthAtEnd(text), 0));
  }
  if ((kinds & 1) === 0 || text.length === 0) return text;
  return text.subarray(0, Math.max(text.length - ((text.at(-1) ?? 0) & 3) - 1, 0));
}

/** Reads a number of up to four bytes from its end. The first one is marked by its first bit. */
function lengthAtEnd(bytes: Bytes): number {
  let value = 0;
  for (const byte of bytes.subarray(-4)) {
    if (byte >= 0x80) value = 0;
    value = value * 128 + (byte & 0x7f);
  }
  return value;
}
