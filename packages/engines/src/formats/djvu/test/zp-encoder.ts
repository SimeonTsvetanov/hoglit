// The other side of the coder, for tests: it packs answers so that `ZpDecoder` reads them again. It goes the same way as the decoder and
// keeps the whole number that stands in the file, so it is slow, and can be read next to it.
import type { Bytes } from "@app/core/contracts";
import { LESS_SURE, STEPS, SURER, THRESHOLDS } from "../coder/states.ts";

/** Packs the answers of one part of a file. */
export class ZpEncoder {
  #low = 0;
  /** So much the decoder adds to the number in the file on its way, and so many bits it has read behind the first 16. */
  #added = 0n;
  #bits = 0;

  /** Packs the next answer, 0 or 1. */
  encode(states: Uint8Array, kind: number, answer: number): void {
    const state = states[kind] ?? 0;
    const whole = this.#low + (STEPS[state] ?? 0);
    const middle = Math.min(whole, 0x6000 + ((whole + this.#low) >> 2));
    if (answer !== (state & 1)) {
      states[kind] = LESS_SURE[state] ?? 0;
      this.#takeUpper(middle);
      return;
    }
    if (middle >= 0x8000 && this.#low >= (THRESHOLDS[state] ?? 0)) states[kind] = SURER[state] ?? 0;
    this.#low = middle;
    this.#widen();
  }

  /** Packs an answer that nobody can foresee. */
  encodeEvenly(answer: number, eighths = 4): void {
    const middle = 0x8000 + ((this.#low * eighths) >> 3);
    if (answer === 1) {
      this.#takeUpper(middle);
      return;
    }
    this.#low = middle;
    this.#widen();
  }

  /** Returns the bytes. The largest number that gives these answers is taken, because behind the end the decoder reads ones. */
  finish(): Bytes {
    const rest = (8 - (this.#bits % 8)) % 8;
    const number = ((0xff_ffn - this.#added + 1n) << BigInt(rest)) - 1n;
    const digits = number.toString(16).padStart((16 + this.#bits + rest) / 4, "0");
    return Uint8Array.from(digits.match(/../g) ?? [], (pair) => Number.parseInt(pair, 16));
  }

  #takeUpper(middle: number): void {
    this.#low += 0x1_00_00 - middle;
    this.#added += BigInt(0x1_00_00 - middle);
    this.#widen();
  }

  #widen(): void {
    while (this.#low >= 0x8000) {
      this.#low = this.#low * 2 - 0x1_00_00;
      this.#added = this.#added * 2n - 0x1_00_00n;
      this.#bits += 1;
    }
  }
}
