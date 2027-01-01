// Makes points of waves (a transform of Deslauriers and Dubuc, undone by lifting). It begins with every 16th point of every 16th row,
// and then puts the points between them in, again and again. Whoever needs a small picture can stop early and save most of the work.
import { SIDE, WAVES } from "./bands.ts";

/** The size of a picture in points. */
export interface Size {
  readonly width: number;
  readonly height: number;
}

/** Where the waves of a block lie in it: the bits of their number belong to the column and the row in turn, the lowest first. */
const PLACES = Array.from({ length: WAVES }, (_, wave) => {
  let [column, row] = [0, 0];
  for (let bit = 0; bit < 5; bit += 1) {
    column = column * 2 + ((wave >> (bit * 2)) & 1);
    row = row * 2 + ((wave >> (bit * 2 + 1)) & 1);
  }
  return { column, row };
});

/**
 * Returns the points of one colour, each with six bits behind the point, from the lowest row up.
 *
 * @param every - Only every so many points across and up: 1, 2, 4, 8 or 16.
 */
export function undoWaves(waves: Int16Array, { width, height }: Size, every: number): Int16Array {
  const [columns, rows] = [Math.ceil(width / every), Math.ceil(height / every)];
  const points = new Int16Array(columns * rows);
  const places = PLACES.map(({ column, row }, wave) => ({ wave, column, row })).filter(
    ({ column, row }) => column % every === 0 && row % every === 0,
  );
  const across = Math.ceil(width / SIDE);
  for (let block = 0; block * WAVES < waves.length; block += 1) {
    const left = ((block % across) * SIDE) / every;
    const bottom = (Math.floor(block / across) * SIDE) / every;
    for (const { wave, column, row } of places) {
      const [x, y] = [left + column / every, bottom + row / every];
      if (x < columns && y < rows) points[y * columns + x] = waves[block * WAVES + wave] ?? 0;
    }
  }
  for (let gap = 16 / every; gap >= 1; gap /= 2) {
    const upwards = { step: gap * columns, count: Math.ceil(rows / gap) };
    lift(points, 0, upwards, { step: gap, count: Math.ceil(columns / gap) });
    for (let row = 0; row < rows; row += gap) {
      lift(points, row * columns, { step: gap, count: Math.ceil(columns / gap) }, ONE);
    }
  }
  return points;
}

/** So many points, each so far from the one before it. */
interface Line {
  readonly step: number;
  readonly count: number;
}

const ONE: Line = { step: 0, count: 1 };

/** Undoes one round along a line, for as many lines beside each other as there are lanes: first the even points, then the odd ones. */
function lift(points: Int16Array, from: number, line: Line, lanes: Line): void {
  const last = line.count - 1;
  for (let at = 0; at <= last; at += 2) {
    liftEven(points, from + at * line.step, lanes, edgesOf(line, at));
  }
  for (let at = 1; at <= last; at += 2) {
    liftOdd(points, from + at * line.step, lanes, edgesOf(line, at));
  }
}

/** The way to the next point and to the third one on both sides, or 0 where the line has none. */
interface Edges {
  readonly before: number;
  readonly after: number;
  readonly farBefore: number;
  readonly farAfter: number;
}

const edgesOf = ({ step, count }: Line, at: number): Edges => ({
  before: at >= 1 ? -step : 0,
  after: at + 1 < count ? step : 0,
  farBefore: at >= 3 ? -3 * step : 0,
  farAfter: at + 3 < count ? 3 * step : 0,
});

function liftEven(points: Int16Array, from: number, lanes: Line, edges: Edges): void {
  const { before, after, farBefore, farAfter } = edges;
  for (let lane = 0, at = from; lane < lanes.count; lane += 1, at += lanes.step) {
    const near =
      (before === 0 ? 0 : (points[at + before] ?? 0)) +
      (after === 0 ? 0 : (points[at + after] ?? 0));
    const far =
      (farBefore === 0 ? 0 : (points[at + farBefore] ?? 0)) +
      (farAfter === 0 ? 0 : (points[at + farAfter] ?? 0));
    points[at] = (points[at] ?? 0) - ((9 * near - far + 16) >> 5);
  }
}

function liftOdd(points: Int16Array, from: number, lanes: Line, edges: Edges): void {
  const { before, after, farBefore, farAfter } = edges;
  const hasAll = farBefore !== 0 && farAfter !== 0;
  for (let lane = 0, at = from; lane < lanes.count; lane += 1, at += lanes.step) {
    const left = points[at + before] ?? 0;
    const near = left + (after === 0 ? left : (points[at + after] ?? 0));
    const between = hasAll
      ? (9 * near - (points[at + farBefore] ?? 0) - (points[at + farAfter] ?? 0) + 8) >> 4
      : (near + 1) >> 1;
    points[at] = (points[at] ?? 0) + between;
  }
}
