// Guesses how fast this device would make speech, before the reader has fetched anything: it multiplies numbers for a moment, as the
// networks do most of the time.

/** So many numbers fit into the nearest memory of any processor. */
const NUMBERS = 2048;
const ROUNDS = 2000;
/** The best of a few tries counts: the others were held up by something else, or the browser had not made them fast yet. */
const TRIES = 5;

/**
 * What one try took, in milliseconds, times the seconds of speech that the networks made in one second. Measured in Chromium on
 * one computer on 2026-12-31: a try of 3.7 ms, and 4.5 seconds. Another processor may be better at one of the two, so this is a guess
 * and no promise. It tells a slow phone from a fast one, not more.
 */
const TRY_TIMES_PACE = 16.7;

/** Adds four sums side by side, because the networks do not wait for the last sum either. */
function tryOnce(numbers: Float32Array, weights: Float32Array): number {
  const start = performance.now();
  let [first, second, third, fourth] = [0, 0, 0, 0];
  for (let round = 0; round < ROUNDS; round += 1) {
    for (let at = 0; at < NUMBERS; at += 4) {
      first += (numbers[at] ?? 0) * (weights[at] ?? 0);
      second += (numbers[at + 1] ?? 0) * (weights[at + 1] ?? 0);
      third += (numbers[at + 2] ?? 0) * (weights[at + 2] ?? 0);
      fourth += (numbers[at + 3] ?? 0) * (weights[at + 3] ?? 0);
    }
    numbers[round % NUMBERS] = (first + second + third + fourth) % 1; // so that no compiler finds out that nobody wants the sums
  }
  return performance.now() - start;
}

/** Returns the seconds of speech that this device makes in one second. It takes some hundredths of a second. */
export function guessPace(): number {
  const numbers = new Float32Array(NUMBERS).fill(0.5);
  const weights = new Float32Array(NUMBERS).fill(0.25);
  const tries = Array.from({ length: TRIES }, () => tryOnce(numbers, weights));
  return TRY_TIMES_PACE / Math.max(0.1, Math.min(...tries));
}
