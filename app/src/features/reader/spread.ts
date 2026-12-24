// How a book uses a window that has room for two pages (docs/SPEC.md S-020): the one place with that rule.
import type { ReadingSettings } from "@app/core/library";
import type { Spread } from "../../shell/layers/index.ts";

/** From this width on two pages stand side by side by themselves. With a hinge they always do. */
const WIDE = 960;

/** Where the text stands, in CSS pixels. */
interface TextRoom {
  readonly columns: { readonly count: 1 | 2; readonly gap: number };
  /** What stays free on the left and on the right of the pages. */
  readonly before: number;
  readonly after: number;
}

/**
 * Says how many pages of text stand side by side, and where.
 *
 * Two only where the window has two pages, whatever the reader has chosen. The engine makes both equally wide, so of two halves
 * beside a hinge the wider one gives way: the space between the texts then lies on the hinge. One page of text beside a hinge
 * stands on the right half and not in the middle.
 *
 * @param spread - The two pages of the window, or nothing when there is one.
 * @param chosen - What the reader has chosen. Nothing: as the window allows.
 */
export function placeText(
  spread: Spread | undefined,
  chosen: ReadingSettings["columns"],
): TextRoom {
  const one = { count: 1, gap: 0 } as const;
  if (spread === undefined) return { columns: one, before: 0, after: 0 };
  const { left, between, right, hasHinge } = spread;
  const isWide = hasHinge || left + between + right >= WIDE;
  if ((chosen ?? (isWide ? 2 : 1)) === 1) {
    return { columns: one, before: hasHinge ? left + between : 0, after: 0 };
  }
  const page = Math.min(left, right);
  return { columns: { count: 2, gap: between }, before: left - page, after: right - page };
}
