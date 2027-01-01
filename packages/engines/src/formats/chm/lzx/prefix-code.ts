// A code in which frequent symbols have few bits, and no code begins like another (Huffman). Only the lengths are stored: the codes
// follow from them, the short ones first, and among those of one length by the number of the symbol.
import type { BitReader } from "./read-bits.ts";

/** Reads the next symbol. `undefined` when the bits are no code. */
export type PrefixCode = (bits: BitReader) => number | undefined;

const MOST_BITS = 16;
/** Codes of up to so many bits are looked up at once; the others are rare. */
const QUICK_BITS = 10;

/** Makes the code of some lengths. A length of 0 is a symbol that does not come. */
export function createPrefixCode(lengths: Uint8Array): PrefixCode {
  const symbols = sortSymbols(lengths);
  const counts = new Uint16Array(MOST_BITS + 1);
  for (const length of lengths) if (length > 0) counts[length] = (counts[length] ?? 0) + 1;
  /** By the length: where the codes of this length end, as 16 bits, and how far a code is from the place of its symbol. */
  const ends = new Uint32Array(MOST_BITS + 1);
  const shifts = new Int32Array(MOST_BITS + 1);
  let [code, place] = [0, 0];
  for (let length = 1; length <= MOST_BITS; length += 1) {
    const count = counts[length] ?? 0;
    shifts[length] = place - code;
    code += count;
    place += count;
    ends[length] = code << (MOST_BITS - length);
    code *= 2;
  }
  const findLength = (next: number, from: number): number => {
    for (let length = from; length <= MOST_BITS; length += 1) {
      if (next < (ends[length] ?? 0)) return length;
    }
    return 0;
  };
  const quick = Uint8Array.from({ length: 1 << QUICK_BITS }, (_, beginning) => {
    const length = findLength(beginning << (MOST_BITS - QUICK_BITS), 1);
    return length > QUICK_BITS ? 0 : length;
  });
  return (bits) => {
    const next = bits.peek();
    const length =
      (quick[next >>> (MOST_BITS - QUICK_BITS)] ?? 0) || findLength(next, QUICK_BITS + 1);
    if (length === 0) return undefined;
    bits.skip(length);
    return symbols[(next >>> (MOST_BITS - length)) + (shifts[length] ?? 0)];
  };
}

function sortSymbols(lengths: Uint8Array): Uint16Array {
  const symbols: number[] = [];
  for (let length = 1; length <= MOST_BITS; length += 1) {
    for (const [symbol, one] of lengths.entries()) if (one === length) symbols.push(symbol);
  }
  return Uint16Array.from(symbols);
}
