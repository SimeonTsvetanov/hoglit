// For how many points a page is drawn.
import type { PageRoom } from "@app/core/contracts";
import type { Size } from "./zoom.ts";

/** More points a page never gets: the browser takes four bytes for each, so this is 64 MB. */
const MOST_POINTS = 16_000_000;

/** Returns the points of this screen in a room that is seen so many times as large. */
export function pointsIn({ width, height }: Size, scale = 1): PageRoom {
  const most = Math.sqrt(MOST_POINTS / Math.max(1, width * height));
  const by = Math.min(scale * devicePixelRatio, most);
  return { width: Math.ceil(width * by), height: Math.ceil(height * by) };
}
