// An MP4 is made of boxes: a size, a name of four letters and what is in it, often more boxes. After ISO/IEC 14496-12.
import { type Bytes, charactersOf } from "@app/core/contracts";
import { joinBytes } from "@app/engines/books";
import { asciiOf, uint32 } from "../numbers.ts";

/** A box, and where its content lies. */
export interface Box {
  readonly name: string;
  readonly from: number;
  readonly to: number;
}

const HEAD = 8;
const LONG_HEAD = 16;

/** Lists the boxes between two places. A damaged one ends the list. */
export function listBoxes(bytes: Bytes, { from, to }: Omit<Box, "name">): readonly Box[] {
  const boxes: Box[] = [];
  let at = from;
  while (at + HEAD <= to) {
    const head = readHead(bytes.subarray(at, at + LONG_HEAD));
    const size = head.size === 0 ? to - at : head.size;
    if (size < head.length || at + size > to) break;
    boxes.push({ name: head.name, from: at + head.length, to: at + size });
    at += size;
  }
  return boxes;
}

/** Reads the head of a box. The size 0 means "to the end of the file". */
export function readHead(bytes: Bytes): { name: string; size: number; length: number } {
  const view = viewOf(bytes);
  const name = charactersOf(bytes.subarray(4, HEAD));
  const size = view.getUint32(0);
  return size === 1 && bytes.length >= LONG_HEAD
    ? { name, size: Number(view.getBigUint64(HEAD)), length: LONG_HEAD }
    : { name, size, length: HEAD };
}

/** Finds a box in a box, by the names on the way to it. */
export function findBox(
  bytes: Bytes,
  within: Omit<Box, "name">,
  ...names: readonly string[]
): Box | undefined {
  let box: Box | undefined = { name: "", ...within };
  for (const name of names) {
    box = box && listBoxes(bytes, box).find((one) => one.name === name);
  }
  return box;
}

/** Reads numbers out of a piece of a file. */
export const viewOf = (bytes: Bytes): DataView =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** Writes a box. */
export function box(name: string, ...content: readonly Bytes[]): Bytes {
  const size = content.reduce((sum, { length }) => sum + length, HEAD);
  return joinBytes([uint32(size), asciiOf(name), ...content]);
}

/** Writes a box that begins with its version and its flags, as many do. */
export const fullBox = (
  name: string,
  { version = 0, flags = 0 }: { readonly version?: number; readonly flags?: number },
  ...content: readonly Bytes[]
): Bytes => box(name, uint32(version * 2 ** 24 + flags), ...content);
