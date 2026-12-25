// From a point of the window to the same point in the frame of the pages.
import type { Point } from "./carets.ts";

/** Returns a point of the window as the frame counts it, or nothing beside the pages. */
export type ToFrame = (x: number, y: number) => Point | undefined;

/** Returns the way from the window into a frame that stands in the paginator. */
export function wayIntoFrame(frame: Document): ToFrame {
  const box = frame.defaultView?.frameElement;
  if (!box) throw new Error("The frame of the pages is gone. Ask for the way on `load`.");
  const root = box.getRootNode() as ShadowRoot; // because the paginator keeps its frame in one
  return (x, y) => {
    // The frame is as wide as all pages together. What reaches beyond the text is cut off by the paginator, and a point there
    // must not find the text of another page.
    if (!root.elementsFromPoint(x, y).includes(box)) return undefined;
    const { left, top } = box.getBoundingClientRect();
    return { x: x - left, y: y - top };
  };
}
