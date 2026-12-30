// How large a page is seen and which part of it. Only calculates: every function takes a view and returns the next one.
import type { PageDress, TurnWay } from "@app/core/contracts";

/** A length across and down, in CSS pixels. */
export interface Size {
  readonly width: number;
  readonly height: number;
}

/** A point of the window of the pages, in CSS pixels from its middle. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** What is seen of the pages: so many times as large as when they are seen whole, and moved so far from the middle. */
export interface View extends Point {
  readonly scale: number;
}

/** What is around a view: the window, and the pages as large as they are when they are seen whole. */
export interface Frame {
  readonly window: Size;
  readonly pages: Size;
}

/** The pages are seen whole. */
const WHOLE: View = { scale: 1, x: 0, y: 0 };

/** Nobody needs a letter larger than that, and a picture has no more to show. */
export const LARGEST = 6;
/** So many times larger two taps make a page: a column of a newspaper then fills a phone. */
export const BY_TAPS = 2.5;
/** Of the window, so much a turn goes down on a page: the last line that was read stays in sight. */
export const STEP_DOWN = 0.88;

/** Returns a view that shows no more empty room than it has to: pages that are smaller than the window stand in its middle. */
export function keepInside({ window, pages }: Frame, { scale, x, y }: View): View {
  const kept = Math.min(LARGEST, Math.max(1, scale));
  const keep = (at: number, page: number, room: number): number => {
    const most = Math.max(0, (page * kept - room) / 2);
    return Math.min(most, Math.max(-most, at));
  };
  return {
    scale: kept,
    x: keep(x, pages.width, window.width),
    y: keep(y, pages.height, window.height),
  };
}

/**
 * Returns the view with which the pages begin.
 *
 * @param from - On pages higher than the window: whether their top is seen, or their end, for who comes back to them.
 */
export function restingView(frame: Frame, fit: PageDress["fit"], from: "top" | "end"): View {
  if (fit !== "width" || frame.pages.width === 0) return WHOLE;
  const scale = frame.window.width / frame.pages.width;
  // Further than any page is high: `keepInside` brings it back to the edge.
  const y = frame.pages.height * LARGEST;
  return keepInside(frame, { scale, x: 0, y: from === "top" ? y : -y });
}

/** Returns the view that is so many times as large, while the point under the fingers stays where it is. */
export function zoomAt(frame: Frame, view: View, by: number, { x, y }: Point): View {
  const scale = Math.min(LARGEST, Math.max(1, view.scale * by));
  const grown = scale / view.scale;
  return keepInside(frame, {
    scale,
    x: x - (x - view.x) * grown,
    y: y - (y - view.y) * grown,
  });
}

/** Returns the view after two taps at a point: larger, or as it rests. */
export function zoomByTaps(frame: Frame, view: View, rest: View, at: Point): View {
  const isLarger = view.scale > rest.scale * 1.01;
  return isLarger ? rest : zoomAt(frame, view, BY_TAPS, at);
}

/** Returns the view further down on the pages, or up, and `undefined` when that way nothing more is to be seen. */
export function stepOnPage(frame: Frame, view: View, way: TurnWay): View | undefined {
  const step = frame.window.height * STEP_DOWN * (way === "forward" ? -1 : 1);
  const next = keepInside(frame, { ...view, y: view.y + step });
  return Math.abs(next.y - view.y) < 1 ? undefined : next;
}

/** Whether the pages are wider than the window: then a finger that goes across moves them, and turns nothing. */
export function isWiderThanWindow({ window, pages }: Frame, { scale }: View): boolean {
  return pages.width * scale > window.width + 1;
}

/** Returns how large a picture is that stands whole in a room, as `object-fit: contain` draws it. */
export function fitInto(room: Size, picture: Size): Size {
  if (picture.width === 0 || picture.height === 0) return room;
  const by = Math.min(room.width / picture.width, room.height / picture.height);
  return { width: picture.width * by, height: picture.height * by };
}
