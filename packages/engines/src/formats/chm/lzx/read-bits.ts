// The bits of LZX: words of two bytes, each with its lowest byte first, and in a word the highest bit first.
import type { Bytes } from "@app/core/contracts";

/** Reads bits one after another. Behind the end all are 0. */
export interface BitReader {
  /** Shows the next 16 bits and leaves them there. */
  readonly peek: () => number;
  /** Goes on by up to 16 bits. */
  readonly skip: (count: number) => void;
  /** Reads a number of up to 17 bits. */
  readonly read: (count: number) => number;
  /** Goes on to the next word, unless one begins here. */
  readonly endWord: () => void;
  /** Goes on to the next word, a whole one when one begins here, and reads bytes from then on. */
  readonly beginBytes: () => void;
  /** Reads bytes, after {@link BitReader.beginBytes}. */
  readonly readBytes: (count: number) => Bytes;
  /** Says whether more was read than there is. */
  readonly isPastEnd: () => boolean;
}

/** Reads the bits of some bytes. */
export function createBitReader(bytes: Bytes): BitReader {
  let at = 0;
  /** The next bits, from the highest one of 32 on. */
  let held = 0;
  let count = 0;
  const fill = (): void => {
    while (count <= 16) {
      held |= ((bytes[at] ?? 0) | ((bytes[at + 1] ?? 0) << 8)) << (16 - count);
      at += 2;
      count += 16;
    }
  };
  const skip = (length: number): void => {
    held <<= length;
    count -= length;
  };
  return {
    peek: () => {
      fill();
      return held >>> 16;
    },
    skip,
    read: (length) => {
      if (length === 0) return 0;
      fill();
      const number = held >>> (32 - length);
      skip(length);
      return number;
    },
    endWord: () => {
      skip(count % 16);
    },
    beginBytes: () => {
      fill();
      skip(count % 16 === 0 ? 16 : count % 16);
      at -= count / 8;
      held = 0;
      count = 0;
    },
    readBytes: (length) => {
      const part = bytes.slice(at, at + length);
      at += length;
      return part;
    },
    isPastEnd: () => at - Math.floor(count / 8) > bytes.length,
  };
}
