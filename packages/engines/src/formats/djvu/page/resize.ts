// Makes a picture as large as the page is shown. Each new point is a mean of the points around its place, and the nearer one counts more.
import type { Size } from "../waves/undo-waves.ts";
import type { Colours } from "./colours.ts";

/** Where the points of the new picture lie in the old one. */
export interface Grid {
  /** So many points of the old picture lie between two of the new one. */
  readonly step: number;
  /** So far from the edge lies the middle of the first point of the old picture, in its own points. */
  readonly edge: number;
}

/** What one line of the new picture takes from the old one. */
interface Plan {
  readonly reach: number;
  /** For each new point the first old one that counts. */
  readonly firsts: Int32Array;
  /** For each new point the shares of `reach` old ones. */
  readonly shares: Float32Array;
}

/** Makes the new picture, from the lowest row up as the old one. */
export function resize(
  { width, height, points }: Colours,
  shown: Size,
  grid: { readonly across: Grid; readonly up: Grid },
): Colours {
  const columns = plan(width, shown.width, grid.across);
  const rows = plan(height, shown.height, grid.up);
  const resized = new Uint8ClampedArray(shown.width * shown.height * 3);
  const line = new Float32Array(width * 3);
  for (let row = 0; row < shown.height; row += 1) {
    line.fill(0);
    for (let near = 0; near < rows.reach; near += 1) {
      const share = rows.shares[row * rows.reach + near] ?? 0;
      if (share === 0) continue;
      const from = clampTo((rows.firsts[row] ?? 0) + near, height) * width * 3;
      for (let at = 0; at < line.length; at += 1) {
        line[at] = (line[at] ?? 0) + (points[from + at] ?? 0) * share;
      }
    }
    resizeRow(line, columns, resized.subarray(row * shown.width * 3, (row + 1) * shown.width * 3));
  }
  return { ...shown, points: resized };
}

function resizeRow(line: Float32Array, columns: Plan, to: Uint8ClampedArray): void {
  const { reach, firsts, shares } = columns;
  const width = line.length / 3;
  for (let column = 0; column < firsts.length; column += 1) {
    let [red, green, blue] = [0, 0, 0];
    for (let near = 0; near < reach; near += 1) {
      const share = shares[column * reach + near] ?? 0;
      const from = clampTo((firsts[column] ?? 0) + near, width) * 3;
      red += (line[from] ?? 0) * share;
      green += (line[from + 1] ?? 0) * share;
      blue += (line[from + 2] ?? 0) * share;
    }
    to[column * 3] = red;
    to[column * 3 + 1] = green;
    to[column * 3 + 2] = blue;
  }
}

function plan(from: number, to: number, { step, edge }: Grid): Plan {
  const half = Math.max(1, step);
  const reach = Math.ceil(half) * 2;
  const firsts = new Int32Array(to);
  const shares = new Float32Array(to * reach);
  for (let at = 0; at < to; at += 1) {
    const middle = Math.min((at + 0.5) * step - edge, from - 1);
    const first = Math.floor(middle) - reach / 2 + 1;
    const near = Array.from({ length: reach }, (_, point) =>
      Math.max(0, 1 - Math.abs(first + point - middle) / half),
    );
    const all = near.reduce((sum, share) => sum + share, 0);
    firsts[at] = first;
    shares.set(
      near.map((share) => share / all),
      at * reach,
    );
  }
  return { reach, firsts, shares };
}

/** At an edge the last point counts for those that are not there. */
const clampTo = (at: number, count: number): number => Math.max(0, Math.min(count - 1, at));
