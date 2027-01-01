// Writes the bits of LZX: into words of two bytes, each with its lowest byte first, and in a word the highest bit first.
import type { Bytes } from "../little-numbers.ts";

/** Takes bits one after another. */
export interface BitWriter {
  /** Writes a number in so many bits. */
  readonly write: (number: number, count: number) => void;
  /** Fills the word up with zeros. With `always`, a word that is full is followed by an empty one. */
  readonly endWord: (always?: boolean) => void;
  /** Writes bytes as they are, where a word begins. */
  readonly writeBytes: (bytes: Uint8Array) => void;
  /** Everything that was written. */
  readonly bytes: () => Bytes;
}

/** Makes an empty writer. */
export function createBitWriter(): BitWriter {
  const out: number[] = [];
  let word = 0;
  let count = 0;
  const writeBit = (bit: number): void => {
    word = word * 2 + bit;
    count += 1;
    if (count < 16) return;
    out.push(word & 0xff, word >>> 8);
    [word, count] = [0, 0];
  };
  return {
    write: (number, length) => {
      for (let bit = length - 1; bit >= 0; bit -= 1) writeBit((number >>> bit) & 1);
    },
    endWord: (always = false) => {
      if (always) writeBit(0);
      while (count > 0) writeBit(0);
    },
    writeBytes: (bytes) => {
      for (const byte of bytes) out.push(byte);
    },
    bytes: () => Uint8Array.from(out),
  };
}
