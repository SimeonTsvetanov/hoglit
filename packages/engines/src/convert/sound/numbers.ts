// Numbers and plain names as bytes, the first byte of a number first: so MP3 and MP4 want them.
import type { Bytes } from "@app/core/contracts";

/** Writes a number in two bytes. */
export const uint16 = (value: number): Bytes => Uint8Array.of(value >>> 8, value);

/** Writes a number in four bytes. */
export const uint32 = (value: number): Bytes => {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value);
  return bytes;
};

/** Writes a number in eight bytes. */
export const uint64 = (value: number): Bytes => {
  const bytes = new Uint8Array(8);
  new DataView(bytes.buffer).setBigUint64(0, BigInt(Math.round(value)));
  return bytes;
};

/** Writes many numbers, each in four bytes. */
export const uint32List = (values: ArrayLike<number>): Bytes => {
  const bytes = new Uint8Array(values.length * 4);
  const view = new DataView(bytes.buffer);
  for (let at = 0; at < values.length; at += 1) view.setUint32(at * 4, values[at] ?? 0);
  return bytes;
};

/** Writes a name whose letters have one byte each. */
export const asciiOf = (text: string): Bytes =>
  Uint8Array.from(text, (letter) => letter.charCodeAt(0));
