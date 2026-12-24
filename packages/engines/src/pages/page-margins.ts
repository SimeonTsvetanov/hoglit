// The free space beside the text, in the way in which the copied engine wants it: as a share of its own width.

/** The widest that the pages get, and the engine's own number (`--_max-inline-size`). In a wider window they stand in the middle. */
const WIDEST = 720;

/**
 * Returns the `gap` of the engine, in per cent, with which the margins on the left and on the right get this wide.
 *
 * @remarks
 * The engine takes half of the gap away on each side of its pages, and then as much again inside of them. Once the pages have
 * reached their widest, only the inner half still counts.
 *
 * @param width - How wide the engine is, in CSS pixels.
 * @param margins - The free space on one side, in CSS pixels. In a wide window it is taken from the widest page.
 */
export function gapFor(width: number, margins: number): number {
  const text = Math.min(width, WIDEST) - 2 * margins;
  const share = (1 - text / width) / 2;
  const isWidest = width * (1 - share) > WIDEST;
  return 100 * (isWidest ? (2 * margins) / (WIDEST + 2 * margins) : share);
}
