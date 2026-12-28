// Lets the time of the style files pass at once.
import type { Page } from "@playwright/test";
import { LONGEST_PAUSE_MS } from "../../../app/src/shell/layers/index.ts";

/** Brings everything to its end that waits or moves on the page, except what moves without an end. */
export async function endWaiting(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const waiting of document.getAnimations()) {
      if (waiting.effect?.getComputedTiming().endTime !== Infinity) waiting.finish();
    }
  });
}

/**
 * Lets every passing note go ("1 book added", "Undo" after a removal), as a touch anywhere else on the screen does. A note does
 * not hear such a touch in its first half second, in which it could be the second tap of a double tap: that is waited out. The
 * touch is given to the window, so it presses nothing.
 */
export async function touchElsewhere(page: Page): Promise<void> {
  await page.waitForTimeout(LONGEST_PAUSE_MS + 100);
  await page.evaluate(() => window.dispatchEvent(new PointerEvent("pointerdown")));
}
