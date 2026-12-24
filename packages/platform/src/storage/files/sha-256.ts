// The fingerprint of a file, computed a piece at a time. The browser's own SHA-256, `crypto.subtle.digest`, wants all bytes
// at once: for a file of 300 MB its process grew to about 1 GB.
//
// Why our own: it hides nothing and guards nothing, so the care that a package for secrets takes is not needed; and the
// whole standard is this one file. sha-256.test.ts compares it with the published examples and with the browser.
// The names in the comments are those of the standard, FIPS 180-4, sections 5 and 6.2.
import type { Bytes } from "@app/core/contracts";

/** SHA-256 works through its input in blocks of 64 bytes. */
const BLOCK_BYTES = 64;
/** The last 8 bytes of the last block hold the length of the input. */
const LENGTH_BYTES = 8;
const WORDS_IN_BLOCK = 16;

/**
 * One constant for each of the 64 rounds, K in the standard: the first 32 bits behind the point of the cube roots of the
 * first 64 primes. Written out and not computed, because the standard of JavaScript leaves the last digits of `Math.cbrt` to
 * each browser.
 */
const ROUND_CONSTANTS = wordsOf(`
  428a2f98 71374491 b5c0fbcf e9b5dba5 3956c25b 59f111f1 923f82a4 ab1c5ed5
  d807aa98 12835b01 243185be 550c7dc3 72be5d74 80deb1fe 9bdc06a7 c19bf174
  e49b69c1 efbe4786 0fc19dc6 240ca1cc 2de92c6f 4a7484aa 5cb0a9dc 76f988da
  983e5152 a831c66d b00327c8 bf597fc7 c6e00bf3 d5a79147 06ca6351 14292967
  27b70a85 2e1b2138 4d2c6dfc 53380d13 650a7354 766a0abb 81c2c92e 92722c85
  a2bfe8a1 a81a664b c24b8b70 c76c51a3 d192e819 d6990624 f40e3585 106aa070
  19a4c116 1e376c08 2748774c 34b0bcb5 391c0cb3 4ed8aa4a 5b9cca4f 682e6ff3
  748f82ee 78a5636f 84c87814 8cc70208 90befffa a4506ceb bef9a3f7 c67178f2
`);
/** The hash before the first block, H(0) in the standard: the same bits of the square roots of the first 8 primes. */
const FIRST_STATE = wordsOf(`
  6a09e667 bb67ae85 3c6ef372 a54ff53a 510e527f 9b05688c 1f83d9ab 5be0cd19
`);

/** A fingerprint that is being made. */
export interface Sha256 {
  /** Adds the next bytes, however many. They are not kept, so the caller may use the memory again. */
  readonly add: (bytes: Bytes) => void;
  /** Returns the hash of all added bytes, as 64 small hexadecimal characters. Called once, at the end. */
  readonly end: () => string;
}

/**
 * Begins a SHA-256.
 *
 * @example
 * const hash = createSha256();
 * for (const piece of pieces) hash.add(piece);
 * const fingerprint = hash.end();
 */
export function createSha256(): Sha256 {
  const state = Int32Array.from(FIRST_STATE);
  /** Bytes that do not fill a block yet. They wait here for the next ones. */
  const rest = new Uint8Array(BLOCK_BYTES);
  let restLength = 0;
  let totalLength = 0;

  const add = (bytes: Bytes): void => {
    totalLength += bytes.length;
    let at = 0;
    if (restLength > 0) {
      at = Math.min(BLOCK_BYTES - restLength, bytes.length);
      rest.set(bytes.subarray(0, at), restLength);
      restLength += at;
      if (restLength < BLOCK_BYTES) return;
      mixBlocks(state, rest);
    }
    const wholeBlocks = bytes.length - ((bytes.length - at) % BLOCK_BYTES);
    mixBlocks(state, bytes.subarray(at, wholeBlocks));
    rest.set(bytes.subarray(wholeBlocks));
    restLength = bytes.length - wholeBlocks;
  };

  return {
    add,
    end: () => {
      add(paddingOf(totalLength));
      return Array.from(state, asHex).join("");
    },
  };
}

/**
 * Returns what the standard adds at the end: a one, as many zeros as fill the last block, and the length in bits.
 *
 * @remarks
 * Exported for its test alone: the upper half of the length counts from 512 MB on, which takes too long to hash there.
 *
 * @param length - How many bytes the input has.
 */
export function paddingOf(length: number): Bytes {
  const used = (length + 1 + LENGTH_BYTES) % BLOCK_BYTES;
  const zeros = used === 0 ? 0 : BLOCK_BYTES - used;
  const padding = new Uint8Array(1 + zeros + LENGTH_BYTES);
  padding[0] = 0x80;
  new DataView(padding.buffer).setBigUint64(1 + zeros, BigInt(length) * 8n);
  return padding;
}

/** Works through whole blocks and leaves the new hash in `state`. */
function mixBlocks(state: Int32Array, blocks: Bytes): void {
  const view = new DataView(blocks.buffer, blocks.byteOffset, blocks.byteLength);
  const schedule = new Int32Array(ROUND_CONSTANTS.length);
  for (let at = 0; at < blocks.length; at += BLOCK_BYTES) {
    fillSchedule(schedule, view, at);
    mixSchedule(state, schedule);
  }
}

/** Makes a word for each round from the 16 words of a block: W in the standard, step 1. */
function fillSchedule(schedule: Int32Array, view: DataView, at: number): void {
  for (let round = 0; round < WORDS_IN_BLOCK; round += 1) {
    schedule[round] = view.getInt32(at + round * 4);
  }
  for (let round = WORDS_IN_BLOCK; round < schedule.length; round += 1) {
    const early = wordAt(schedule, round - 15);
    const late = wordAt(schedule, round - 2);
    const smallSigma0 = rotate(early, 7) ^ rotate(early, 18) ^ (early >>> 3);
    const smallSigma1 = rotate(late, 17) ^ rotate(late, 19) ^ (late >>> 10);
    // The typed array cuts each sum to 32 bits, as the standard wants it. Below, `| 0` does the same for a variable.
    schedule[round] =
      wordAt(schedule, round - 16) + smallSigma0 + wordAt(schedule, round - 7) + smallSigma1;
  }
}

/** Mixes one block into the hash: steps 2 to 4 of the standard, with its names for the eight words. */
function mixSchedule(state: Int32Array, schedule: Int32Array): void {
  let a = wordAt(state, 0);
  let b = wordAt(state, 1);
  let c = wordAt(state, 2);
  let d = wordAt(state, 3);
  let e = wordAt(state, 4);
  let f = wordAt(state, 5);
  let g = wordAt(state, 6);
  let h = wordAt(state, 7);
  for (let round = 0; round < schedule.length; round += 1) {
    const bigSigma1 = rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25);
    const choice = (e & f) ^ (~e & g);
    const t1 = h + bigSigma1 + choice + wordAt(ROUND_CONSTANTS, round) + wordAt(schedule, round);
    const bigSigma0 = rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22);
    const majority = (a & b) ^ (a & c) ^ (b & c);
    h = g;
    g = f;
    f = e;
    e = (d + t1) | 0;
    d = c;
    c = b;
    b = a;
    a = (t1 + bigSigma0 + majority) | 0;
  }
  for (const [index, word] of [a, b, c, d, e, f, g, h].entries()) {
    state[index] = wordAt(state, index) + word;
  }
}

/** Reads a word. The 0 is for the compiler, which does not know that every index here is inside its array. */
function wordAt(words: Int32Array, index: number): number {
  return words[index] ?? 0;
}

/** Turns a word to the right by some bits: what falls out comes in again on the left. */
function rotate(word: number, bits: number): number {
  return (word >>> bits) | (word << (32 - bits));
}

function asHex(word: number): string {
  return (word >>> 0).toString(16).padStart(8, "0");
}

/** Reads words of 32 bits, written as the standard prints them. */
function wordsOf(hexadecimals: string): Int32Array {
  return Int32Array.from(hexadecimals.trim().split(/\s+/), (word) => Number.parseInt(word, 16));
}
