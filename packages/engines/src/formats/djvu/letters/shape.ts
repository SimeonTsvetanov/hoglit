// The shape of a letter: its points, and around them an edge of white, so that whoever looks at the neighbours of a point never falls off.
// Its rows are counted from below, as everything in a DjVu.

/** So much white lies on the left and on the right of each row, and below and above all rows. */
const EDGE = 3;

/** A letter, a part of one, or a stain. A point is 1 where there is ink. */
export interface Shape {
  readonly width: number;
  readonly height: number;
  readonly points: Uint8Array;
  /** So many points lie from one row to the next. */
  readonly step: number;
  /** Where the lowest point on the left lies. */
  readonly begin: number;
}

/** Makes a shape without ink. */
export function createShape(width: number, height: number): Shape {
  const step = width + 2 * EDGE;
  const points = new Uint8Array(step * (height + 2 * EDGE));
  return { width, height, points, step, begin: EDGE * step + EDGE };
}

/** The ink of a shape without the empty rows and columns around it, and where it lay. */
export interface Ink {
  readonly shape: Shape;
  readonly left: number;
  readonly bottom: number;
}

/** Cuts away what is empty at the edges. */
export function findInk(whole: Shape): Ink {
  const { points, step, begin, width, height } = whole;
  let [left, right, bottom, top] = [width, -1, height, -1];
  for (let row = 0; row < height; row += 1) {
    const from = begin + row * step;
    const first = points.indexOf(1, from) - from;
    if (first < 0 || first >= width) continue;
    left = Math.min(left, first);
    right = Math.max(right, points.lastIndexOf(1, from + width - 1) - from);
    bottom = Math.min(bottom, row);
    top = row;
  }
  if (top < 0) return { shape: createShape(0, 0), left: 0, bottom: 0 };
  if (right - left + 1 === width && top - bottom + 1 === height) {
    return { shape: whole, left: 0, bottom: 0 };
  }
  const shape = createShape(right - left + 1, top - bottom + 1);
  layOver(whole, shape, { left: -left, bottom: -bottom });
  return { shape, left, bottom };
}

/** Copies the points of a shape into another one, moved by so many. What falls outside is left out. */
export function layOver(
  from: Shape,
  to: Shape,
  { left, bottom }: { readonly left: number; readonly bottom: number },
): void {
  const first = Math.max(0, -EDGE - left);
  const last = Math.min(from.width, to.width + EDGE - left);
  if (last <= first) return;
  for (let row = 0; row < from.height; row += 1) {
    const target = row + bottom;
    if (target < -EDGE || target >= to.height + EDGE) continue;
    const at = from.begin + row * from.step;
    to.points.set(
      from.points.subarray(at + first, at + last),
      to.begin + target * to.step + left + first,
    );
  }
}
