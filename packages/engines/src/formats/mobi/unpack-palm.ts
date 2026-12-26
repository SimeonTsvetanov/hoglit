// The packing of the Palm, in which most MOBI books are written: a letter as it is, a pair of a space and a letter as one byte, and a
// part that has stood there already as its distance and its length.
import type { Bytes } from "@app/core/contracts";

/** The most bytes that one step adds. */
const LONGEST_STEP = 10;

/**
 * Unpacks one piece of the text.
 *
 * @param limit - The most bytes that it may have.
 * @returns `undefined` when it has more, or points in front of its beginning.
 */
export function unpackPalm(packed: Bytes, limit: number): Bytes | undefined {
  const text = new Uint8Array(limit + LONGEST_STEP);
  let length = 0;
  let at = 0;
  while (at < packed.length) {
    const byte = packed[at] ?? 0;
    at += 1;
    if (length > limit) return undefined;
    if (byte >= 1 && byte <= 8) {
      // So many bytes stand there as they are.
      const plain = packed.subarray(at, at + byte);
      text.set(plain, length);
      length += plain.length;
      at += byte;
    } else if (byte < 0x80) {
      text[length] = byte;
      length += 1;
    } else if (byte < 0xc0) {
      const pair = (byte << 8) | (packed[at] ?? 0);
      at += 1;
      const distance = (pair >>> 3) & 0x7ff;
      if (distance === 0 || distance > length) return undefined;
      // One by one, because the part may overlap itself: that is how a line of stars is packed.
      for (let left = (pair & 7) + 3; left > 0; left -= 1) {
        text[length] = text[length - distance] ?? 0;
        length += 1;
      }
    } else {
      text[length] = 0x20;
      text[length + 1] = byte ^ 0x80;
      length += 2;
    }
  }
  return length > limit ? undefined : text.slice(0, length);
}
