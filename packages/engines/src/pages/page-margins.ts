// The free space beside the text and between two pages, in the way in which the copied engine wants it.
import type { PageDress } from "@app/core/contracts";

/** The widest that one page gets, with its margins. In a wider window the pages stand in the middle. */
const WIDEST = 640;

/** What the copied engine is told before a layout. */
interface PageRoom {
  /** Its `gap`, in per cent: half of it lies on each side of a text, so between two texts there is all of it. */
  readonly gap: number;
  /** Its `max-inline-size`, in CSS pixels: how wide one page can get. */
  readonly page: number;
}

/**
 * Returns how wide a page is and how much of it stays free.
 *
 * @remarks
 * The engine takes the gap `g` as a share of its own kind: of pages that are `s` wide together, `g / (1 - g) * s` stays free.
 *
 * It lays the text out anew when the box around its pages gets another size, and that box gets no wider than `page` for each of
 * them. So `page` is never what just fits: the engine would not hear of a window that grows. For two it has to be less than the
 * window, or the engine makes only one.
 *
 * @param width - How wide the engine is, in CSS pixels.
 */
export function roomFor(width: number, { margins, columns }: PageDress): PageRoom {
  const { count } = columns;
  // Of the space between two pages each takes its half, and on its other side as much: so the middle of the engine, and with it
  // a hinge, always lies between the two.
  const between = count === 1 ? 0 : columns.gap;
  const free = 2 * margins + between;
  const widest = WIDEST + between;
  const page = count === 1 ? widest : Math.min(widest, width - 1);
  const pages = Math.min(width, page * count);
  return { gap: (100 * free) / (pages + free), page };
}
