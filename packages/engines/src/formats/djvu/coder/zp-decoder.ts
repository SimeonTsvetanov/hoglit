// The Z'-Coder, with which everything in a DjVu is packed: the letters, the pictures, the lists and the text. It packs answers to questions
// with yes and no. Whoever reads asks the same questions in the same order, and the coder learns for each kind of question which answer to
// expect, so that an expected one takes far less than a bit.
import type { Bytes } from "@app/core/contracts";
import { LESS_SURE, STEPS, SURER, THRESHOLDS } from "./states.ts";

/** Behind the last byte stand ones without an end. A reader that has taken so many bytes of them is lost in a broken file. */
const BYTES_PAST_END = 64;

/** Reads the answers of one part of a file. */
export class ZpDecoder {
  readonly #bytes: Bytes;
  /** Where the interval of the possible numbers begins, and the number in the file: 16 bits of each. */
  #low = 0;
  #code: number;
  /** The byte that is being taken apart, and how many of its bits are left. */
  #byte = 0;
  #bitsLeft = 0;
  #at = 2;

  constructor(bytes: Bytes) {
    this.#bytes = bytes;
    this.#code = (bytes[0] ?? 0xff) * 256 + (bytes[1] ?? 0xff);
  }

  /** Says whether far more was read than there is. */
  get isLost(): boolean {
    return this.#at > this.#bytes.length + BYTES_PAST_END;
  }

  /**
   * Reads the next answer, 0 or 1.
   *
   * @param states - What the coder has learned, one number for each kind of question, all 0 at the beginning.
   * @param kind - The kind of this question.
   */
  decide(states: Uint8Array, kind: number): number {
    const state = states[kind] ?? 0;
    const expected = state & 1;
    let middle = this.#low + (STEPS[state] ?? 0);
    const most = 0x6000 + ((middle + this.#low) >> 2);
    if (middle > most) middle = most;
    if (this.#code >= middle) {
      // Only an answer that costs a bit teaches the coder something. The description leaves that out, and every packer does it.
      if (middle >= 0x8000) {
        const isSure = this.#low < (THRESHOLDS[state] ?? 0);
        if (!isSure) states[kind] = SURER[state] ?? 0;
        this.#low = middle;
        this.#widen();
      } else {
        this.#low = middle;
      }
      return expected;
    }
    states[kind] = LESS_SURE[state] ?? 0;
    this.#takeUpper(middle);
    return 1 - expected;
  }

  /**
   * Reads an answer that nobody can foresee, such as the sign of a number.
   *
   * @param eighths - How the interval is divided: by 4 in lists and letters, and by 3 in pictures.
   */
  decideEvenly(eighths = 4): number {
    const middle = 0x8000 + ((this.#low * eighths) >> 3);
    if (this.#code >= middle) {
      this.#low = middle;
      this.#widen();
      return 0;
    }
    this.#takeUpper(middle);
    return 1;
  }

  /** Goes into the part of the interval where the answer is that was not expected. */
  #takeUpper(middle: number): void {
    this.#low += 0x1_00_00 - middle;
    this.#code += 0x1_00_00 - middle;
    this.#widen();
  }

  /** Makes the interval larger again, by a bit of the file for each doubling. */
  #widen(): void {
    while (this.#low >= 0x8000) {
      if (this.#bitsLeft === 0) {
        this.#byte = this.#bytes[this.#at] ?? 0xff;
        this.#at += 1;
        this.#bitsLeft = 8;
      }
      this.#bitsLeft -= 1;
      this.#low = this.#low * 2 - 0x1_00_00;
      this.#code = this.#code * 2 - 0x1_00_00 + ((this.#byte >> this.#bitsLeft) & 1);
    }
  }
}
