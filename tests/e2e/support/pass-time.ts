// Lets the time of the style files pass at once.
import type { Page } from "@playwright/test";

/** Brings everything to its end that waits or moves on the page, except what moves without an end. */
export async function endWaiting(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const waiting of document.getAnimations()) {
      if (waiting.effect?.getComputedTiming().endTime !== Infinity) waiting.finish();
    }
  });
}
