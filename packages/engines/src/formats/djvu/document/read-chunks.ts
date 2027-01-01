// The chunks of which a DjVu is made, as every file of the kind IFF: a name of four letters, a length, and so many bytes.
import { type Bytes, charactersOf } from "@app/core/contracts";
import { b32 } from "./large-numbers.ts";

/** A chunk. One that is cut short has fewer bytes than it says. */
export interface Chunk {
  readonly name: string;
  readonly bytes: Bytes;
}

/** Before the bytes of a chunk stand its name and its length. */
export const HEAD = 8;

/** Lists the chunks from a place on. Each begins at an even place. */
export function readChunks(bytes: Bytes, from = 0): readonly Chunk[] {
  const chunks: Chunk[] = [];
  let at = from;
  while (at + HEAD <= bytes.length) {
    const length = b32(bytes, at + 4);
    const begin = at + HEAD;
    const name = charactersOf(bytes.subarray(at, at + 4));
    chunks.push({ name, bytes: bytes.subarray(begin, begin + length) });
    at = begin + length + (length % 2);
  }
  return chunks;
}
