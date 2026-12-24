// The last moment of a sheet: React has taken it out of the page, and it still sinks below the edge.
import { isStill } from "../look/index.ts";

/** What scrolls in a sheet. Outside the page the browser forgets how far. */
const SCROLLING = ".sheet-content, .screen-content";

/**
 * Follows the element of a sheet, as its `ref`. When the sheet is closed, the same element comes back for a moment, below its
 * edge at the end, and nobody can press or hear it any more. One that something else lay over just goes.
 */
export function letSheetSink(sheet: HTMLElement | null): (() => void) | undefined {
  if (sheet === null) return undefined;
  return () => {
    const pages = sheet.parentElement;
    if (pages === null || sheet.inert || isStill()) return;
    const scrolled = [...sheet.querySelectorAll(SCROLLING)].map(
      (box) => [box, box.scrollTop] as const,
    );
    // React calls this just before it takes the element out. While developing it also calls it for an element that stays.
    queueMicrotask(() => {
      if (sheet.isConnected || !pages.isConnected) return;
      sheet.inert = true;
      sheet.setAttribute("aria-hidden", "true");
      sheet.removeAttribute("data-screen");
      sheet.classList.add("layers-leaving");
      pages.append(sheet);
      for (const [box, top] of scrolled) box.scrollTop = top;
      const leaving = sheet.getAnimations({ subtree: true }).map(({ finished }) => finished);
      void Promise.allSettled(leaving).then(() => {
        sheet.remove();
      });
    });
  };
}
