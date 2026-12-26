// The numbers of a MOBI: its first byte is the largest part, unlike in a ZIP.
import type { Bytes } from "@app/core/contracts";

/** What stands in a field that means "there is none". A number behind the end of the bytes is taken for it too, so nothing throws. */
export const NONE = 0xffffffff;

/** Returns the number in one, two or four bytes. */
export function numberAt(bytes: Bytes, at: number, length: 1 | 2 | 4 = 4): number {
  if (at + length > bytes.length) return NONE;
  let number = 0;
  for (const byte of bytes.subarray(at, at + length)) number = number * 256 + byte;
  return number;
}

/** A number of a length that it tells itself, with the place behind it. */
export interface OpenNumber {
  readonly value: number;
  readonly end: number;
}

/** Reads a number of up to four bytes of seven bits each. The last one is marked by its first bit. */
export function openNumberAt(bytes: Bytes, at: number): OpenNumber {
  let value = 0;
  let end = at;
  while (end < bytes.length && end < at + 4) {
    const byte = bytes[end] ?? 0;
    end += 1;
    value = value * 128 + (byte & 0x7f);
    if (byte >= 0x80) break;
  }
  return { value, end };
}

/** Joins bytes. */
export function joinBytes(parts: readonly Bytes[]): Bytes {
  const joined = new Uint8Array(parts.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const part of parts) {
    joined.set(part, at);
    at += part.length;
  }
  return joined;
}
