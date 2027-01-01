// The letters on the page, as large as it is shown: how much ink each point has, and which colour.
import type { Letter, Letters } from "../letters/read-letters.ts";
import type { Size } from "../waves/undo-waves.ts";
import type { Palette } from "./read-palette.ts";

/** Says for each point of the page, in its full size, whether there is ink. */
function layLetters({ letters }: Letters, { width, height }: Size): Uint8Array {
  const page = new Uint8Array(width * height);
  for (const letter of letters) {
    forEachRow(letter, { width, height }, ({ points, from, to, at }) => {
      for (let point = from; point < to; point += 1) {
        if (points[point] === 1) page[at + point - from] = 1;
      }
    });
  }
  return page;
}

/** A row of a letter, as far as it is on the page. */
interface Row {
  readonly points: Uint8Array;
  readonly from: number;
  readonly to: number;
  /** Where its first point lies on the page. */
  readonly at: number;
}

function forEachRow(
  { shape, left, bottom }: Letter,
  { width, height }: Size,
  use: (row: Row) => void,
): void {
  const first = Math.max(0, -left);
  const last = Math.min(shape.width, width - left);
  if (last <= first) return;
  const { points, begin, step } = shape;
  for (let row = Math.max(0, -bottom); row < Math.min(shape.height, height - bottom); row += 1) {
    const from = begin + row * step;
    const at = (bottom + row) * width + left + first;
    use({ points, from: from + first, to: from + last, at });
  }
}

/** Returns for each point as it is shown which share of it is ink, from 0 to 255. The point is a box of points of the page. */
export function shareInk(letters: Letters, page: Size, shown: Size): Uint8Array {
  const ink = layLetters(letters, page);
  const shares = new Uint8Array(shown.width * shown.height);
  const columns = Uint32Array.from({ length: shown.width + 1 }, (_, column) =>
    Math.floor((column * page.width) / shown.width),
  );
  const sums = new Uint32Array(shown.width);
  for (let row = 0; row < shown.height; row += 1) {
    const from = Math.floor((row * page.height) / shown.height);
    const to = Math.floor(((row + 1) * page.height) / shown.height);
    sums.fill(0);
    for (let line = from * page.width; line < to * page.width; line += page.width) {
      addRow(ink, line, columns, sums);
    }
    for (let column = 0; column < shown.width; column += 1) {
      const width = (columns[column + 1] ?? 0) - (columns[column] ?? 0);
      const share = ((sums[column] ?? 0) * 255) / (width * (to - from));
      shares[row * shown.width + column] = Math.round(share);
    }
  }
  return shares;
}

function addRow(ink: Uint8Array, line: number, columns: Uint32Array, sums: Uint32Array): void {
  let at = line;
  for (let column = 0; column < sums.length; column += 1) {
    const end = line + (columns[column + 1] ?? 0);
    let sum = 0;
    while (at < end) {
      sum += ink[at] ?? 0;
      at += 1;
    }
    sums[column] = (sums[column] ?? 0) + sum;
  }
}

/** Returns the colour of the ink at each point as it is shown, three bytes for each. Without ink a point stays black. */
export function colourInk(
  { letters }: Letters,
  { colourOf }: Palette,
  page: Size,
  shown: Size,
): Uint8ClampedArray {
  const colours = new Uint8ClampedArray(shown.width * shown.height * 3);
  for (const [number, letter] of letters.entries()) {
    const colour = colourOf(number);
    if (colour.every((part) => part === 0)) continue;
    forEachRow(letter, page, ({ points, from, to, at }) => {
      const row = Math.floor((Math.floor(at / page.width) * shown.height) / page.height);
      const left = (at % page.width) - from;
      for (let point = from; point < to; point += 1) {
        if (points[point] !== 1) continue;
        const column = Math.floor(((left + point) * shown.width) / page.width);
        colours.set(colour, (row * shown.width + column) * 3);
      }
    });
  }
  return colours;
}
