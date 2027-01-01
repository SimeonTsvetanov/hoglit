// Packs bytes as LZX for a test, in the plainest way that uses every part of the format: the codes are always the same, and the three kinds
// of blocks take turns, one for each frame.
import type { Bytes } from "../little-numbers.ts";
import { type BitWriter, createBitWriter } from "./write-bits.ts";

/** So many bytes come between two new words. */
export const FRAME = 0x8000;
/** The kinds of blocks. */
const [VERBATIM, ALIGNED, STORED] = [1, 2, 3];
const LETTERS = 256;
/** For a window of 2^16 bytes, which has 32 slots, every letter and every kind of match has 9 bits. */
const MAIN_LENGTHS = new Uint8Array(512).fill(9);
/** Seven long lengths have 7 bits, and the others 8. */
const LENGTH_LENGTHS = new Uint8Array(249).fill(8).fill(7, 0, 7);
/** The symbols in which lengths are written here. Each has 3 bits, and its code is its place. */
const SMALL_SYMBOLS = [0, 1, 8, 9, 10, 17, 18, 19];

const SLOT_BITS = Array.from({ length: 32 }, (_, slot) => (slot < 4 ? 0 : (slot >> 1) - 1));

/** A letter, or how far back the same letters stand and how many they are. */
type Token = number | { readonly distance: number; readonly length: number };

/** Packs a run that stands for itself. Returns its bytes, and where each frame begins. */
export function packLzx(run: Uint8Array): { readonly bytes: Bytes; readonly frames: number[] } {
  const bits = createBitWriter();
  const writer = new BlockWriter(bits);
  const frames: number[] = [];
  bits.write(0, 1);
  for (let from = 0; from < run.length; from += FRAME) {
    frames.push(from === 0 ? 0 : bits.bytes().length);
    const to = Math.min(run.length, from + FRAME);
    writer.write(run, from, to);
    bits.endWord();
  }
  return { bytes: bits.bytes(), frames };
}

class BlockWriter {
  readonly #bits: BitWriter;
  #recent = [1, 1, 1];
  #mainLengths = new Uint8Array(MAIN_LENGTHS.length);
  #lengthLengths = new Uint8Array(LENGTH_LENGTHS.length);
  #number = 0;

  constructor(bits: BitWriter) {
    this.#bits = bits;
  }

  /** Writes a part of a run as one block. */
  write(run: Uint8Array, from: number, to: number): void {
    const kind = [VERBATIM, ALIGNED, STORED][this.#number % 3] ?? VERBATIM;
    this.#number += 1;
    this.#bits.write(kind, 3);
    this.#bits.write((to - from) >>> 16, 8);
    this.#bits.write((to - from) & 0xffff, 16);
    if (kind === STORED) {
      this.#writeStored(run.subarray(from, to));
      return;
    }
    if (kind === ALIGNED) for (let symbol = 0; symbol < 8; symbol += 1) this.#bits.write(3, 3);
    const tokens = findTokens(run, from, to);
    const hasLong = tokens.some((token) => typeof token !== "number" && token.length >= 9);
    const lengthLengths = hasLong ? LENGTH_LENGTHS : new Uint8Array(LENGTH_LENGTHS.length);
    writeLengths(this.#bits, this.#mainLengths.subarray(0, LETTERS), MAIN_LENGTHS);
    writeLengths(this.#bits, this.#mainLengths.subarray(LETTERS), MAIN_LENGTHS);
    writeLengths(this.#bits, this.#lengthLengths, lengthLengths);
    this.#mainLengths = MAIN_LENGTHS;
    this.#lengthLengths = lengthLengths;
    for (const token of tokens) this.#writeToken(token, kind === ALIGNED);
  }

  #writeStored(bytes: Uint8Array): void {
    this.#bits.endWord(true);
    this.#bits.writeBytes(new Uint8Array(Uint32Array.from(this.#recent).buffer));
    this.#bits.writeBytes(bytes);
    if (bytes.length % 2 === 1) this.#bits.writeBytes(Uint8Array.of(0));
  }

  #writeToken(token: Token, isAligned: boolean): void {
    if (typeof token === "number") {
      this.#bits.write(token, 9);
      return;
    }
    const [slot, more] = this.#findSlot(token.distance);
    this.#bits.write(LETTERS + slot * 8 + Math.min(7, token.length - 2), 9);
    if (token.length >= 9) {
      const symbol = token.length - 9;
      if (symbol < 7) this.#bits.write(symbol, 7);
      else this.#bits.write(symbol + 7, 8);
    }
    const count = SLOT_BITS[slot] ?? 0;
    // In an aligned block the last three bits have a code. All eight codes have three bits here, so they look the same.
    if (isAligned && count >= 3) this.#bits.write(more >>> 3, count - 3);
    else this.#bits.write(more, count);
    if (isAligned && count >= 3) this.#bits.write(more & 7, 3);
  }

  #findSlot(distance: number): readonly [slot: number, more: number] {
    const [first = 1, second = 1] = this.#recent;
    const known = this.#recent.indexOf(distance);
    if (known === 0) return [0, 0];
    if (known > 0) {
      [this.#recent[0], this.#recent[known]] = [distance, first];
      return [known, 0];
    }
    this.#recent = [distance, first, second];
    let begin = 3; // the first slot that is a distance begins at 3, because every distance is written as 2 more
    let slot = 3;
    while (begin + 2 ** (SLOT_BITS[slot] ?? 0) <= distance + 2) {
      begin += 2 ** (SLOT_BITS[slot] ?? 0);
      slot += 1;
    }
    return [slot, distance + 2 - begin];
  }
}

/** Finds matches by the last place where the same three letters stood. */
function findTokens(run: Uint8Array, from: number, to: number): readonly Token[] {
  const tokens: Token[] = [];
  const places = new Map<number, number>();
  const keyAt = (at: number): number =>
    (run[at] ?? 0) * 0x1_00_00 + (run[at + 1] ?? 0) * 0x1_00 + (run[at + 2] ?? 0);
  for (let at = 0; at < from; at += 1) places.set(keyAt(at), at);
  for (let at = from; at < to;) {
    const place = places.get(keyAt(at));
    let length = 0;
    if (place !== undefined && at - place < 0xfff0) {
      while (length < 257 && at + length < to && run[place + length] === run[at + length]) {
        length += 1;
      }
    }
    const isMatch = place !== undefined && length >= 3;
    tokens.push(isMatch ? { distance: at - place, length } : (run[at] ?? 0));
    const next = at + (isMatch ? length : 1);
    for (; at < next; at += 1) places.set(keyAt(at), at);
  }
  return tokens;
}

/** Writes lengths as the difference to those before, and a row of the same ones at once. */
function writeLengths(bits: BitWriter, before: Uint8Array, all: Uint8Array): void {
  const lengths = all.subarray(0, before.length);
  const symbolAt = (at: number): number => ((before[at] ?? 0) + 17 - (lengths[at] ?? 0)) % 17;
  const write = (symbol: number): void => {
    bits.write(SMALL_SYMBOLS.indexOf(symbol), 3);
  };
  for (let symbol = 0; symbol < 20; symbol += 1) {
    bits.write(SMALL_SYMBOLS.includes(symbol) ? 3 : 0, 4);
  }
  for (let at = 0; at < lengths.length;) {
    let count = 1;
    while (at + count < lengths.length && count < 51 && lengths[at + count] === lengths[at]) {
      count += 1;
    }
    const isZero = lengths[at] === 0;
    if (isZero && count >= 20) {
      write(18);
      bits.write(count - 20, 5);
    } else if (isZero && count >= 4) {
      count = Math.min(count, 19);
      write(17);
      bits.write(count - 4, 4);
    } else if (count >= 4) {
      count = Math.min(count, 5);
      write(19);
      bits.write(count - 4, 1);
      write(symbolAt(at));
    } else {
      count = 1;
      write(symbolAt(at));
    }
    at += count;
  }
}
