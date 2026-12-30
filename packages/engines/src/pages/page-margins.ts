// The free space beside the text and between two pages, in the way in which the copied engine wants it.
import type { PageDress } from "@app/core/contracts";

/**
 * The widest that a page gets, with its margins, when one or two stand side by side. In a wider window they stand in the middle.
 * One alone fills an open Fold and an upright tablet: that is where a second one comes by itself (docs/SPEC.md, S-020).
 */
const WIDEST = { 1: 960, 2: 640 } as const;

/**
 * The widest that the text of a roll gets, with its margins. It is one page, however many the reader has chosen: with two it is as narrow
 * as in a book, because a long line is hard to follow.
 */
const WIDEST_ROLL = { 1: 960, 2: 720 } as const;

/** Returns how wide the text of a roll gets, with its margins, in CSS pixels. */
export const widestOnRoll = ({ columns }: Pick<PageDress, "columns">): number =>
  WIDEST_ROLL[columns.count];

/** What stays free above and below the text, in CSS pixels. */
export const ABOVE_AND_BELOW = 24;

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
  const widest = WIDEST[count] + between;
  const page = count === 1 ? widest : Math.min(widest, width - 1);
  const pages = Math.min(width, page * count);
  return { gap: (100 * free) / (pages + free), page };
}
