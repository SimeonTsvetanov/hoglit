// Writes the numbers of an old file of Office, in which the first byte is the smallest part.

/** Bytes that go into a made file. */
export type Bytes = Uint8Array<ArrayBuffer>;

/** Writes a number in so many bytes. */
export function little(value: number, length: 1 | 2 | 4 = 4): Bytes {
  return Uint8Array.from({ length }, (_, at) => Math.floor(value / 256 ** at) % 256);
}

/** Writes letters with two bytes each. */
export const wide = (text: string): Bytes => Uint8Array.from(Buffer.from(text, "utf16le"));

/** Puts bytes one behind another. */
export function joinAll(...parts: readonly Uint8Array[]): Bytes {
  return Uint8Array.from(Buffer.concat(parts));
}

/** Fills bytes up with zeros, so that their length can be divided by a number. */
export function padTo(bytes: Uint8Array, size: number): Bytes {
  const padded = new Uint8Array(Math.ceil(bytes.length / size) * size);
  padded.set(bytes);
  return padded;
}

/** Writes numbers into empty bytes, each at its place and with four bytes. */
export function fillPlaces(length: number, fields: Readonly<Record<number, number>>): Bytes {
  const bytes = new Uint8Array(length);
  for (const [at, value] of Object.entries(fields)) bytes.set(little(value), Number(at));
  return bytes;
}
