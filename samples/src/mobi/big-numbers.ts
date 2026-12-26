// Writes the numbers of a MOBI, in which the first byte is the largest part.

/** Writes a number in one, two or four bytes. */
export function writeNumber(value: number, length: 1 | 2 | 4 = 4): Uint8Array {
  const bytes = new Uint8Array(length);
  for (let at = length - 1, left = value; at >= 0; at -= 1, left = Math.floor(left / 256)) {
    bytes[at] = left % 256;
  }
  return bytes;
}

/** Writes a number in bytes of seven bits each. The last one is marked by its first bit. */
export function writeOpenNumber(value: number): Uint8Array {
  const bytes = [(value % 128) | 0x80];
  for (let left = Math.floor(value / 128); left > 0; left = Math.floor(left / 128)) {
    bytes.unshift(left % 128);
  }
  return Uint8Array.from(bytes);
}

/** Joins texts, in UTF-8, and bytes. */
export function join(...parts: readonly (string | Uint8Array)[]): Uint8Array {
  return Uint8Array.from(Buffer.concat(parts.map((part) => Buffer.from(part as Uint8Array))));
}

/** Writes numbers into a header, each at its place. Everything else in it is 0. */
export function fillHeader(length: number, fields: Readonly<Record<number, number>>): Uint8Array {
  const header = new Uint8Array(length);
  for (const [at, value] of Object.entries(fields)) header.set(writeNumber(value), Number(at));
  return header;
}
