// CRC-32, the checksum that stands in a ZIP beside every file. Programs that unpack compare it.
import type { Bytes } from "@app/core/contracts";

/** The polynomial of the ZIP format, its bits from the last to the first. */
const POLYNOMIAL = 0xedb88320;

/** What each of the 256 bytes does to the sum. */
const TABLE = Uint32Array.from({ length: 256 }, (_, byte) => {
  let sum = byte;
  for (let bit = 0; bit < 8; bit += 1) sum = sum & 1 ? (sum >>> 1) ^ POLYNOMIAL : sum >>> 1;
  return sum;
});

/**
 * Adds bytes to a checksum. A file is read in parts, so the sum of the parts before goes in; the first one starts from 0.
 *
 * @example
 * checksumOf(second, checksumOf(first)); // that of both, one after the other
 */
export function checksumOf(bytes: Bytes, before = 0): number {
  let sum = ~before;
  for (const byte of bytes) sum = (sum >>> 8) ^ (TABLE[(sum ^ byte) & 0xff] ?? 0);
  return ~sum >>> 0;
}
