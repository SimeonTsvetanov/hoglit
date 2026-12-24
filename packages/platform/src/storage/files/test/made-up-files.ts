// Files for the kit: bytes that look like nothing, and sources that hand them out.
import type { BookFile, Bytes } from "@app/core/contracts";

/**
 * The most that a body may have of a file in memory, and so the size of a piece. Not the constant of the code itself: the
 * kit has to notice when that one grows.
 */
export const FOUR_MB = 4 * 1024 * 1024;

/** Makes bytes that differ from piece to piece, so that a piece at the wrong place is noticed. The seed makes other files. */
export function madeUpBytes(length: number, seed = 1): Bytes {
  const bytes = new Uint8Array(length);
  // A plain loop, because `Uint8Array.from` takes ten times as long, and the kit makes hundreds of megabytes.
  // A row of 251 bytes, a prime, does not fit into a piece of 4 MB: so each piece begins at another place of the row.
  for (let at = 0; at < length; at += 1) bytes[at] = (at + seed) % 251;
  return bytes;
}

/**
 * Makes a source of bytes in memory. What it hands out is a window into them, as a body may do that has the whole file: who
 * takes the memory of a piece away takes all of it.
 */
export function sourceOf(bytes: Bytes): BookFile {
  return {
    size: bytes.length,
    read: (from, to) => Promise.resolve({ ok: true, value: bytes.subarray(from, to) }),
  };
}

/** Returns the SHA-256 as the browser or Node computes it: not with our code, so it can prove ours. */
export async function sha256Of(bytes: Bytes): Promise<string> {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
