// Numbers in the bytes of a DjVu. They stand with their highest byte first, and a place behind the end reads as 0.
import type { Bytes } from "@app/core/contracts";

/** Returns the number in two bytes. */
export const b16 = (bytes: Bytes, at: number): number =>
  (bytes[at] ?? 0) * 0x100 + (bytes[at + 1] ?? 0);

/** Returns the number in three bytes. */
export const b24 = (bytes: Bytes, at: number): number =>
  b16(bytes, at) * 0x100 + (bytes[at + 2] ?? 0);

/** Returns the number in four bytes. */
export const b32 = (bytes: Bytes, at: number): number =>
  b16(bytes, at) * 0x1_00_00 + b16(bytes, at + 2);
