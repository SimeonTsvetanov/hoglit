// What the frame and its styles tell each other about sizes.
import { PAGE_LENGTH, PAGE_WIDTH } from "./page-styles.ts";

/** Returns how much room the text takes. */
export function extentOf({ body, documentElement: root }: Document): string {
  // The body has a rectangle on each page. A box that the browser cannot divide makes the pages higher and not more.
  return `${String(body.getClientRects().length)} pages, ${String(root.scrollHeight)} px`;
}

/** Writes down for our styles what they cannot know by themselves: how large one page is. */
export function writeMeasures(
  { documentElement: root, body, defaultView }: Document,
  width: number,
): void {
  const isAcross = defaultView?.getComputedStyle(body).writingMode === "horizontal-tb";
  root.style.setProperty(PAGE_WIDTH, `${String(width)}px`);
  root.style.setProperty(PAGE_LENGTH, isAcross ? "100vh" : "100vw");
}
