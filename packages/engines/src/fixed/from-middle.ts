// From a point of our page to one of the window of the pages.
import type { Point } from "./zoom.ts";

/** Returns where a point lies, counted from the middle of an element. */
export function fromMiddle(element: Element, { x, y }: Point): Point {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: x - left - width / 2, y: y - top - height / 2 };
}
