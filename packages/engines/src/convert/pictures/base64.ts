// Writes bytes as letters, for a file that is text and has its pictures in it.
import type { Bytes } from "@app/core/contracts";

/** So many bytes at a time: a multiple of three leaves no gap between the pieces, and a call takes no more arguments than these. */
const PIECE = 3 * 10_000;

/** Returns bytes in Base64. */
export function toBase64(bytes: Bytes): string {
  const pieces: string[] = [];
  for (let from = 0; from < bytes.length; from += PIECE) {
    pieces.push(btoa(String.fromCharCode(...bytes.subarray(from, from + PIECE))));
  }
  return pieces.join("");
}
