// Numbers in the bytes of an old file of Office. They stand with their lowest byte first, and a place behind the end reads as 0: a damaged
// file then says "nothing", and no reader of this folder has to ask for the length before each number.
import type { Bytes } from "@app/core/contracts";

/** Returns the byte at a place. */
export const u8 = (bytes: Bytes, at: number): number => bytes[at] ?? 0;

/** Returns the number in two bytes. */
export const u16 = (bytes: Bytes, at: number): number => u8(bytes, at) + u8(bytes, at + 1) * 0x100;

/** Returns the number in four bytes. */
export const u32 = (bytes: Bytes, at: number): number =>
  u16(bytes, at) + u16(bytes, at + 2) * 0x1_00_00;

/** Returns letters of two bytes each. */
export const text16 = (bytes: Bytes, at: number, length: number): string =>
  new TextDecoder("utf-16le", { ignoreBOM: true }).decode(bytes.subarray(at, at + length * 2));

/** Places in the text, and what stands in the file for each: most lists of Word are written like this. */
export interface PlaceList {
  /** One more than there are things: the last one is where the last thing ends. */
  readonly places: readonly number[];
  /** Where the bytes of each thing begin. */
  readonly things: readonly number[];
}

/** Reads a list of places, each with a thing of so many bytes. All places come first. */
export function readPlaces(
  bytes: Bytes,
  { from, length }: { readonly from: number; readonly length: number },
  size: number,
): PlaceList {
  const inside = Math.min(length, bytes.length - from);
  const count = Math.max(0, Math.floor((inside - 4) / (4 + size)));
  if (count === 0) return { places: [], things: [] };
  return {
    places: Array.from({ length: count + 1 }, (_, at) => u32(bytes, from + at * 4)),
    things: Array.from({ length: count }, (_, at) => from + (count + 1) * 4 + at * size),
  };
}
