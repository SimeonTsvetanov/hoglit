// The numbers between the letters of a page: how large a letter is, where it stands, which one it repeats. A number is a row of answers:
// is it negative, in which range is it, and where in that range. Every range is twice as large as the one before it.
import type { ZpDecoder } from "../coder/zp-decoder.ts";

/** The largest number that a file can write. */
export const MOST = 262_142;

/** What the coder has learned about one kind of number. */
export interface NumberHabits {
  readonly sign: Uint8Array;
  /** First those of the numbers from 0 on, then those of the negative ones. */
  readonly sides: readonly [RangeHabits, RangeHabits];
}

interface RangeHabits {
  /** One question for each range: is the number beyond it? */
  readonly beyond: Uint8Array;
  /** The questions within each range that was met. */
  readonly within: Map<number, Uint8Array>;
}

/** Begins to learn about a kind of number. */
export function createHabits(): NumberHabits {
  const side = (): RangeHabits => ({ beyond: new Uint8Array(32), within: new Map() });
  return { sign: new Uint8Array(1), sides: [side(), side()] };
}

/** Reads a number. What is certain from its limits alone was not written. */
export function readNumber(
  coder: ZpDecoder,
  habits: NumberHabits,
  { from, to }: { readonly from: number; readonly to: number },
): number {
  const isNegative = to < 0 || (from < 0 && coder.decide(habits.sign, 0) === 0);
  // -1 is written as 0 is, -2 as 1, and so on.
  return isNegative
    ? -1 - readSize(coder, habits.sides[1], { from: Math.max(0, -1 - to), to: -1 - from })
    : readSize(coder, habits.sides[0], { from: Math.max(0, from), to });
}

function readSize(
  coder: ZpDecoder,
  { beyond, within }: RangeHabits,
  { from, to }: { readonly from: number; readonly to: number },
): number {
  /** Is it so many or more? */
  const isAtLeast = (limit: number, states: Uint8Array, kind: number): boolean => {
    if (from >= limit) return true;
    return to >= limit && coder.decide(states, kind) === 1;
  };
  let range = 0;
  while (isAtLeast(2 ** (range + 1) - 1, beyond, range)) range += 1;
  let states = within.get(range);
  if (states === undefined) {
    states = new Uint8Array(2 ** range);
    within.set(range, states);
  }
  let begin = 2 ** range - 1;
  let node = 1;
  for (let half = 2 ** (range - 1); half >= 1; half /= 2) {
    const isUpper = isAtLeast(begin + half, states, node);
    if (isUpper) begin += half;
    node = node * 2 + (isUpper ? 1 : 0);
  }
  return begin;
}
