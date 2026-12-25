// One page or two: the rule of decision L15, with its numbers in one place.
import type { WindowShape } from "@app/platform/window";

/** Where one page stands, in CSS pixels from the left edge. Every page is as tall as the window. */
export interface PageSpan {
  readonly start: number;
  readonly width: number;
}

/** The pages of the window, from left to right. */
export type Pages = readonly [PageSpan] | readonly [PageSpan, PageSpan];

/** Tells whether a hinge or a crease lies between two pages: then no line of a text may cross their middle. */
export const isParted = ({ hinge }: WindowShape, pages: Pages): boolean =>
  hinge?.runs === "down" && pages.length === 2;

/** Tells whether a hinge takes a part of the window. A crease does not: a screen may lie across it. */
export const isDivided = ({ hinge }: WindowShape): boolean =>
  hinge?.runs === "down" && hinge.size > 0;

/**
 * How wide a page may be. Every screen is drawn for one page, so nothing is checked below 320 or above 800; only a `full`
 * screen gets both pages, and divides them itself.
 */
const PAGE_WIDTH = { least: 320, most: 800 };

/** In a lower window two pages are too low to hold a picture and its text. */
const LEAST_HEIGHT_OF_TWO = 560;

/**
 * Divides a window into pages, which never overlap, never lie on a hinge and are never wider than 800.
 *
 * A hinge that runs down makes two pages, one on each side. Without one there are two equal pages in the middle from
 * 640 × 560 on, else one. A hinge that runs across changes nothing: it lies across the pages, not between them.
 *
 * @example
 * divideIntoPages({ width: 1280, height: 800, hinge: undefined, posture: "flat" });
 * // [{ start: 0, width: 640 }, { start: 640, width: 640 }]
 */
export function divideIntoPages({ width, height, hinge }: WindowShape): Pages {
  if (hinge?.runs === "down") {
    return standBeside({ start: hinge.start, end: hinge.start + hinge.size }, width);
  }
  const hasRoomForTwo = width >= 2 * PAGE_WIDTH.least && height >= LEAST_HEIGHT_OF_TWO;
  return hasRoomForTwo
    ? standBeside({ start: width / 2, end: width / 2 }, width)
    : [centreBetween(0, width)];
}

/** Puts a page on each side of a gap, close to it, so that both look like one open book. */
function standBeside(gap: { readonly start: number; readonly end: number }, width: number): Pages {
  const left = gap.start;
  const right = width - gap.end;
  if (Math.min(left, right) < PAGE_WIDTH.least) {
    // A window that lies mostly beside the hinge, as in split screen. The larger side is one page, so that nothing has
    // to be read across the hinge.
    return [left > right ? centreBetween(0, left) : centreBetween(gap.end, width)];
  }
  const leftWidth = Math.min(left, PAGE_WIDTH.most);
  return [
    { start: left - leftWidth, width: leftWidth },
    { start: gap.end, width: Math.min(right, PAGE_WIDTH.most) },
  ];
}

/** Puts one page into the middle of a part of the window. */
function centreBetween(start: number, end: number): PageSpan {
  const room = end - start;
  const width = Math.min(room, PAGE_WIDTH.most);
  return { start: start + (room - width) / 2, width };
}
