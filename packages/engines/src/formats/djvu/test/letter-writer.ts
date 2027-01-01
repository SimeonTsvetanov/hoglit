// The other side of the letters, for tests: it packs the records of a page as the description of the format says, point by point and
// without the shortcuts of the reader.
import type { Bytes } from "@app/core/contracts";
import { MOST } from "../letters/read-number.ts";
import { ZpEncoder } from "./zp-encoder.ts";

/** A shape as a test writes it: a text for each row, the highest first, with "#" where there is ink. */
export type Rows = readonly string[];

/** What has been learned about one kind of number, by the questions asked so far. */
type Habits = Map<string, Uint8Array>;

/** Writes the records of one part, in the order of the calls. */
export class LetterWriter {
  readonly #coder = new ZpEncoder();
  #habits = new Map<string, Habits>();
  readonly #flags = new Uint8Array(2);
  readonly #alone = new Uint8Array(1 << 10);
  readonly #refined = new Uint8Array(1 << 11);

  kind(kind: number): this {
    return this.number("kind", kind, 0, 11);
  }

  /** Writes a number between two limits. */
  number(name: string, value: number, from = -MOST - 1, to = MOST): this {
    const habits = this.#habits.get(name) ?? new Map<string, Uint8Array>();
    this.#habits.set(name, habits);
    const ask = (question: string, answer: boolean): void => {
      const states = habits.get(question) ?? new Uint8Array(1);
      habits.set(question, states);
      this.#coder.encode(states, 0, answer ? 1 : 0);
    };
    const isNegative = value < 0;
    if (from < 0 && to >= 0) ask("sign", !isNegative);
    const size = isNegative ? -1 - value : value;
    const least = isNegative ? Math.max(0, -1 - to) : Math.max(0, from);
    const most = isNegative ? -1 - from : to;
    const askFor = (question: string, limit: number): boolean => {
      if (least < limit && most >= limit) ask(`${String(isNegative)} ${question}`, size >= limit);
      return size >= limit;
    };
    let range = 0;
    while (askFor(`beyond ${String(range)}`, 2 ** (range + 1) - 1)) range += 1;
    let begin = 2 ** range - 1;
    for (let half = 2 ** (range - 1); half >= 1; half /= 2) {
      const middle = begin + half;
      if (askFor(`from ${String(middle)} by ${String(half)}`, middle)) begin = middle;
    }
    return this;
  }

  /** Writes an answer to one of the two questions that stand alone: 0 for a second round of points, 1 for a new line. */
  flag(question: 0 | 1, answer: boolean): this {
    this.#coder.encode(this.#flags, question, answer ? 1 : 0);
    return this;
  }

  /** Writes the size and the points of a shape that is like none before it. */
  shape(rows: Rows): this {
    const [width, height] = [rows[0]?.length ?? 0, rows.length];
    this.number("width", width, 0).number("height", height, 0);
    forEachPoint(rows, (point, x, y) => {
      const near = [-1, 0, 1].map((across) => pointAt(rows, x + across, y + 2));
      const above = [-2, -1, 0, 1, 2].map((across) => pointAt(rows, x + across, y + 1));
      const before = [-2, -1].map((across) => pointAt(rows, x + across, y));
      this.#coder.encode(this.#alone, toNumber([...near, ...above, ...before]), point);
    });
    return this;
  }

  /** Writes a shape as the difference from an earlier one. */
  refine(rows: Rows, earlier: Rows): this {
    const [width, height] = [rows[0]?.length ?? 0, rows.length];
    this.number("width more", width - (earlier[0]?.length ?? 0));
    this.number("height more", height - earlier.length);
    const middle = (size: number): number => Math.floor((size - 1) / 2);
    const right = middle(earlier[0]?.length ?? 0) - middle(width);
    const up = middle(earlier.length) - middle(height);
    forEachPoint(rows, (point, x, y) => {
      const old = (across: number, higher: number): number =>
        pointAt(earlier, x + right + across, y + up + higher);
      const own = [-1, 0, 1].map((across) => pointAt(rows, x + across, y + 1));
      const same = [-1, 0, 1].map((across) => old(across, 0));
      const below = [-1, 0, 1].map((across) => old(across, -1));
      const near = [...own, pointAt(rows, x - 1, y), old(0, 1), ...same, ...below];
      this.#coder.encode(this.#refined, toNumber(near), point);
    });
    return this;
  }

  /** Writes the beginning of a part: so many shapes from elsewhere, and its size. */
  start(width: number, height: number, shared = 0): this {
    if (shared > 0) this.kind(9).number("shared", shared, 0);
    return this.kind(0).number("size", width, 0).number("size", height, 0).flag(0, false);
  }

  /** Forgets everything that was learned about numbers. */
  reset(): this {
    this.kind(9);
    this.#habits = new Map();
    return this;
  }

  finish(): Bytes {
    return this.kind(11).#coder.finish();
  }
}

const toNumber = (points: readonly number[]): number =>
  points.reduce((number, point) => number * 2 + point, 0);

/** Rows are counted from below. */
const pointAt = (rows: Rows, x: number, y: number): number =>
  rows[rows.length - 1 - y]?.[x] === "#" ? 1 : 0;

function forEachPoint(rows: Rows, use: (point: number, x: number, y: number) => void): void {
  for (let y = rows.length - 1; y >= 0; y -= 1) {
    for (let x = 0; x < (rows[0]?.length ?? 0); x += 1) use(pointAt(rows, x, y), x, y);
  }
}
