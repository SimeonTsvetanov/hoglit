// The lengths of the codes of a block. They are packed too: each as the difference to the length that the symbol had in the block before, and
// with a small code of its own.
import { createPrefixCode } from "./prefix-code.ts";
import type { BitReader } from "./read-bits.ts";

const SMALL_SYMBOLS = 20;
/** Symbols that say that a length comes several times. */
const [FEW_ZEROS, MANY_ZEROS, SAME] = [17, 18, 19];

/** Changes the lengths of the symbols from one place to another. Returns whether the bits made sense. */
export function readLengths(
  bits: BitReader,
  lengths: Uint8Array,
  { from, to }: { readonly from: number; readonly to: number },
): boolean {
  const code = createPrefixCode(Uint8Array.from({ length: SMALL_SYMBOLS }, () => bits.read(4)));
  let at = from;
  while (at < to) {
    const symbol = code(bits);
    if (symbol === undefined) return false;
    let count = 1;
    let length = 0;
    if (symbol === FEW_ZEROS) count = 4 + bits.read(4);
    else if (symbol === MANY_ZEROS) count = 20 + bits.read(5);
    else {
      let difference: number | undefined = symbol;
      if (symbol === SAME) {
        count = 4 + bits.read(1);
        difference = code(bits);
      }
      if (difference === undefined || difference > 16) return false;
      length = ((lengths[at] ?? 0) + 17 - difference) % 17;
    }
    if (at + count > to) return false;
    lengths.fill(length, at, at + count);
    at += count;
  }
  return true;
}
