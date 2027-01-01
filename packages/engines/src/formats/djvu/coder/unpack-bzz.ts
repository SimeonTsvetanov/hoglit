// Unpacks BZZ, the packing for everything in a DjVu that is no picture: the list of its pages, its contents and its text. Each block is
// sorted in such a way that equal letters stand together (the transform of Burrows and Wheeler), and is then written as places in a list
// of letters that has those used most at its beginning.
import type { Bytes } from "@app/core/contracts";
import { ZpDecoder } from "./zp-decoder.ts";

/** A packer makes no larger blocks. */
const MOST_BYTES_OF_BLOCK = 4 * 1024 * 1024;
/** In the place of a letter: here the block ends, before it was sorted. */
const END = 256;
const KINDS = 262;

/** Unpacks a part. Returns `undefined` when it is broken, or holds more than so many bytes. */
export function unpackBzz(packed: Bytes, mostBytes: number): Bytes | undefined {
  const coder = new ZpDecoder(packed);
  const states = new Uint8Array(KINDS);
  const blocks: Bytes[] = [];
  let length = 0;
  for (let size = readRaw(coder, 24); size > 0; size = readRaw(coder, 24)) {
    length += size - 1;
    if (size > MOST_BYTES_OF_BLOCK || length > mostBytes) return undefined;
    const block = undoSorting(readSorted(coder, states, size));
    if (block === undefined || coder.isLost) return undefined;
    blocks.push(block);
  }
  const bytes = new Uint8Array(length);
  let at = 0;
  for (const block of blocks) {
    bytes.set(block, at);
    at += block.length;
  }
  return bytes;
}

function readRaw(coder: ZpDecoder, bits: number): number {
  let value = 0;
  for (let bit = 0; bit < bits; bit += 1) value = value * 2 + coder.decideEvenly();
  return value;
}

/** A block as it was written: sorted, and with the place in it where its end came to stand. */
interface SortedBlock {
  readonly letters: Uint8Array;
  readonly end: number;
}

function readSorted(coder: ZpDecoder, states: Uint8Array, size: number): SortedBlock {
  const speed = coder.decideEvenly() === 0 ? 0 : 1 + coder.decideEvenly();
  const list = new LetterList(speed);
  const letters = new Uint8Array(size);
  let end = -1;
  let place = 3;
  for (let at = 0; at < size; at += 1) {
    place = readPlace(coder, states, Math.min(place, 2));
    if (place === END) end = at;
    else letters[at] = list.take(place);
  }
  return { letters, end };
}

/** Reads a place in the list. The first two have questions of their own, which depend on the place before. */
function readPlace(coder: ZpDecoder, states: Uint8Array, before: number): number {
  if (coder.decide(states, before) === 1) return 0;
  if (coder.decide(states, before + 3) === 1) return 1;
  let kind = 6;
  for (let bits = 1; bits < 8; bits += 1) {
    const count = 1 << bits;
    if (coder.decide(states, kind) === 1) {
      let value = 1;
      while (value < count) value = value * 2 + coder.decide(states, kind + value);
      return value;
    }
    kind += count;
  }
  return END;
}

/** The letters, with those used most at the beginning. Only for the first four it is known how often. */
class LetterList {
  readonly #letters = Uint8Array.from({ length: 256 }, (_, letter) => letter);
  readonly #counts: [number, number, number, number] = [0, 0, 0, 0];
  readonly #speed: number;
  /** What a letter counts now. It grows, so that what was long ago counts less. */
  #worth = 4;

  constructor(speed: number) {
    this.#speed = speed;
  }

  /** Returns the letter at a place, and moves it to the front of those that were used less. */
  take(place: number): number {
    const letters = this.#letters;
    const counts = this.#counts;
    const letter = letters[place] ?? 0;
    this.#worth += this.#worth >> this.#speed;
    if (this.#worth > 0x10_00_00_00) {
      this.#worth >>= 24;
      for (const index of [0, 1, 2, 3] as const) counts[index] >>= 24;
    }
    const count = this.#worth + (counts[place] ?? 0);
    let to = place;
    if (to > 3) {
      letters.copyWithin(4, 3, to);
      to = 3;
    }
    while (to > 0 && count >= (counts[to - 1] ?? 0)) {
      letters[to] = letters[to - 1] ?? 0;
      counts[to] = counts[to - 1] ?? 0;
      to -= 1;
    }
    letters[to] = letter;
    counts[to] = count;
    return letter;
  }
}

/** Follows the letters from the end of the block to its beginning. */
function undoSorting({ letters, end }: SortedBlock): Bytes | undefined {
  const size = letters.length;
  if (end < 1) return undefined;
  const counts = new Uint32Array(256);
  /** How many letters of the same kind stand before each. */
  const ranks = new Uint32Array(size);
  for (const [at, letter] of letters.entries()) {
    if (at === end) continue;
    ranks[at] = counts[letter] ?? 0;
    counts[letter] = (counts[letter] ?? 0) + 1;
  }
  const begins = new Uint32Array(256);
  for (let letter = 0, next = 1; letter < 256; letter += 1) {
    begins[letter] = next;
    next += counts[letter] ?? 0;
  }
  const block = new Uint8Array(size - 1);
  let from = 0;
  for (let at = size - 2; at >= 0; at -= 1) {
    const letter = letters[from] ?? 0;
    block[at] = letter;
    from = (begins[letter] ?? 0) + (ranks[from] ?? 0);
  }
  return from === end ? block : undefined;
}
