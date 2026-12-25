// How long a voice needs for a text. No device says it before, so it is learned from what was said.

/** The first guess: about 14 letters a second. */
const FIRST_MS = 70;
/** How much the last sentence counts against all before it. */
const NEW_SHARE = 0.3;
/** A shorter text says nothing about the pace: most of its time is the pause behind it. */
const LEAST_LETTERS = 20;

/** The pace of one voice at one speed. */
export class VoicePace {
  #msPerLetter: number;

  constructor(speed: number) {
    this.#msPerLetter = FIRST_MS / speed;
  }

  /** Learns from a sentence that was said without a pause. */
  learn(words: string, ms: number): void {
    if (words.length < LEAST_LETTERS || ms <= 0) return;
    this.#msPerLetter += (ms / words.length - this.#msPerLetter) * NEW_SHARE;
  }

  /** Returns how many milliseconds the voice needs for so many letters. */
  msFor(letters: number): number {
    return letters * this.#msPerLetter;
  }
}
