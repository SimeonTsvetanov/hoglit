// Numbers in the bytes of the old files of Windows. They stand with their lowest byte first, and a place behind the end reads as 0: a damaged
// file then says "nothing", and nobody has to ask for the length before each number.
import type { Bytes } from "@app/core/contracts";

/** Returns the byte at a place. */
export const u8 = (bytes: Bytes, at: number): number => bytes[at] ?? 0;

/** Returns the number in two bytes. */
export const u16 = (bytes: Bytes, at: number): number => u8(bytes, at) + u8(bytes, at + 1) * 0x100;

/** Returns the number in four bytes. */
export const u32 = (bytes: Bytes, at: number): number =>
  u16(bytes, at) + u16(bytes, at + 2) * 0x1_00_00;
