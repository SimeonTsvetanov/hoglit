// Turns a page that lay on its side in the scanner.
import type { Colours } from "./colours.ts";
import type { Turn } from "./read-page.ts";

/** Returns the picture as it is read. */
export function turnPicture(picture: Colours, turn: Turn): Colours {
  if (turn === "none") return picture;
  const { width, height, points } = picture;
  const isOver = turn === "over";
  const turned = { width: isOver ? width : height, height: isOver ? height : width };
  const to = new Uint8ClampedArray(points.length);
  for (let row = 0, from = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1, from += 3) {
      const [x, y] = PLACES[turn](column, row, picture);
      const at = (y * turned.width + x) * 3;
      to[at] = points[from] ?? 0;
      to[at + 1] = points[from + 1] ?? 0;
      to[at + 2] = points[from + 2] ?? 0;
    }
  }
  return { ...turned, points: to };
}

/** Where a point goes. Rows are counted from below. */
const PLACES: Record<
  Exclude<Turn, "none">,
  (column: number, row: number, size: Colours) => readonly [x: number, y: number]
> = {
  left: (column, row, { height }) => [height - 1 - row, column],
  right: (column, row, { width }) => [row, width - 1 - column],
  over: (column, row, { width, height }) => [width - 1 - column, height - 1 - row],
};
