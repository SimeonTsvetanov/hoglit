// Unpacks LZX, the packing of Microsoft for its help files. What was unpacked is the dictionary: the packed text is a row of letters, and of
// matches, which say how far back the same letters stood and how many they are. It comes in blocks, each with codes of its own, and
// after every 32,768 bytes the packed bits begin at a new word.
import type { Bytes } from "@app/core/contracts";
import { createPrefixCode, type PrefixCode } from "./prefix-code.ts";
import { type BitReader, createBitReader } from "./read-bits.ts";
import { readLengths } from "./read-lengths.ts";

/** So many bytes come between two new words. */
export const FRAME = 0x8000;
/** The kinds of blocks. In the second one the last bits of a distance have a code too. */
const [VERBATIM, ALIGNED, STORED] = [1, 2, 3];
const LETTERS = 256;
const LENGTH_SYMBOLS = 249;

/** How a distance is written: as a slot, which gives where it begins, and the bits that are added. */
const SLOT_BITS = Array.from({ length: 50 }, (_, slot) =>
  slot < 4 ? 0 : Math.min(17, Math.floor(slot / 2) - 1),
);
const SLOT_BEGINS = SLOT_BITS.reduce<number[]>(
  (begins, bits, slot) => [...begins, (begins[slot] ?? 0) + 2 ** bits],
  [0],
);
/** How many slots there are for a window of 2^15 bytes, 2^16 and so on. */
const SLOT_COUNTS = [30, 32, 34, 36, 38, 42, 50];

/** What there is to unpack. */
export interface PackedRun {
  readonly packed: Bytes;
  /** How many bytes come out. */
  readonly length: number;
  /** How far back a match may lead, as a power of two: 15 to 21. */
  readonly windowBits: number;
}

/** Unpacks a run that stands for itself. Returns `undefined` when it is broken. */
export function unpackLzx(run: PackedRun): Bytes | undefined {
  const slots = SLOT_COUNTS[run.windowBits - 15];
  return slots === undefined ? undefined : new Unpacking(run, slots).unpack();
}

class Unpacking {
  readonly #bits: BitReader;
  readonly #out: Bytes;
  #at = 0;
  /** The last three distances, the newest first. A match often has one of them again. */
  readonly #recent: [number, number, number] = [1, 1, 1];
  readonly #mainLengths: Uint8Array;
  readonly #lengthLengths = new Uint8Array(LENGTH_SYMBOLS);
  #main: PrefixCode = () => undefined;
  #lengths: PrefixCode = () => undefined;
  #aligned: PrefixCode = () => undefined;
  #kind = 0;
  /** What is left of the block. */
  #left = 0;
  #endsOdd = false;

  constructor({ packed, length }: PackedRun, slots: number) {
    this.#bits = createBitReader(packed);
    this.#out = new Uint8Array(length);
    this.#mainLengths = new Uint8Array(LETTERS + slots * 8);
  }

  unpack(): Bytes | undefined {
    // A program would have its jumps rewritten. In a book nobody asks for it, and a file that does is none that we know.
    if (this.#bits.read(1) === 1) return undefined;
    while (this.#at < this.#out.length) {
      const end = Math.min(this.#at + FRAME, this.#out.length);
      while (this.#at < end) if (!this.#unpackPart(end)) return undefined;
      if (this.#kind !== STORED) this.#bits.endWord();
      if (this.#bits.isPastEnd()) return undefined;
    }
    return this.#out;
  }

  /** Unpacks what one block has before the end of the frame. */
  #unpackPart(end: number): boolean {
    if (this.#left === 0 && !this.#beginBlock()) return false;
    const from = this.#at;
    const to = Math.min(end, from + this.#left);
    if (this.#kind === STORED) {
      this.#out.set(this.#bits.readBytes(to - from), from);
      this.#at = to;
    } else {
      while (this.#at < to) if (!this.#unpackSymbol()) return false;
    }
    this.#left -= this.#at - from;
    return this.#left >= 0;
  }

  #beginBlock(): boolean {
    const bits = this.#bits;
    if (this.#kind === STORED && this.#endsOdd) bits.readBytes(1);
    this.#kind = bits.read(3);
    this.#left = bits.read(8) * 0x1_00_00 + bits.read(16);
    this.#endsOdd = this.#left % 2 === 1;
    if (this.#left === 0) return false;
    if (this.#kind === STORED) return this.#beginStored();
    if (this.#kind !== VERBATIM && this.#kind !== ALIGNED) return false;
    if (this.#kind === ALIGNED) {
      this.#aligned = createPrefixCode(Uint8Array.from({ length: 8 }, () => bits.read(3)));
    }
    const symbols = this.#mainLengths.length;
    const isRead =
      readLengths(bits, this.#mainLengths, { from: 0, to: LETTERS }) &&
      readLengths(bits, this.#mainLengths, { from: LETTERS, to: symbols }) &&
      readLengths(bits, this.#lengthLengths, { from: 0, to: LENGTH_SYMBOLS });
    this.#main = createPrefixCode(this.#mainLengths);
    this.#lengths = createPrefixCode(this.#lengthLengths);
    return isRead;
  }

  /** Bytes that could not be packed stand as they are, behind the last three distances. */
  #beginStored(): boolean {
    this.#bits.beginBytes();
    const view = new DataView(this.#bits.readBytes(12).buffer);
    if (view.byteLength < 12) return false;
    for (const index of [0, 1, 2] as const) this.#recent[index] = view.getUint32(index * 4, true);
    return true;
  }

  #unpackSymbol(): boolean {
    const symbol = this.#main(this.#bits);
    if (symbol === undefined) return false;
    if (symbol < LETTERS) {
      this.#out[this.#at] = symbol;
      this.#at += 1;
      return true;
    }
    let length = ((symbol - LETTERS) & 7) + 2;
    if (length === 9) {
      const more = this.#lengths(this.#bits);
      if (more === undefined) return false;
      length += more;
    }
    const distance = this.#readDistance((symbol - LETTERS) >>> 3);
    return distance !== undefined && this.#copy(distance, length);
  }

  /** The first three slots are the last three distances. One that is used again becomes the newest. */
  #readDistance(slot: number): number | undefined {
    const recent = this.#recent;
    const [first, second, third] = recent;
    if (slot === 0) return first;
    if (slot === 1) [recent[0], recent[1]] = [second, first];
    else if (slot === 2) [recent[0], recent[2]] = [third, first];
    else {
      const more = this.#readSlotBits(SLOT_BITS[slot] ?? 0);
      if (more === undefined) return undefined;
      [recent[0], recent[1], recent[2]] = [(SLOT_BEGINS[slot] ?? 0) - 2 + more, first, second];
    }
    return recent[0];
  }

  #readSlotBits(count: number): number | undefined {
    if (this.#kind !== ALIGNED || count < 3) return this.#bits.read(count);
    const high = this.#bits.read(count - 3);
    const low = this.#aligned(this.#bits);
    return low === undefined ? undefined : high * 8 + low;
  }

  #copy(distance: number, length: number): boolean {
    const [out, at] = [this.#out, this.#at];
    if (distance < 1 || distance > at) return false;
    // The last frame is packed as a full one, so its last match may reach over the end.
    const end = Math.min(at + length, out.length);
    // One by one, because a match may reach into what it writes itself: a distance of 1 repeats a letter.
    for (let index = at; index < end; index += 1) out[index] = out[index - distance] ?? 0;
    this.#at = end;
    return true;
  }
}
