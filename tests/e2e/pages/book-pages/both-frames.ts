// Runs in Node: the two kinds of frame in which whatever the reader does has to end the same.
import type { Page } from "@playwright/test";

/** The name of each, and whether it is deaf: whether it calls no listener of ours, as in Safari (WebKit bug 218086). */
export const BOTH_FRAMES = [
  ["the frame of this browser", false],
  ["a frame that hears nothing", true],
] as const;

/** Makes the frame of every book that is opened on this page from now on deaf. */
export const deafen = (page: Page): Promise<void> =>
  page.evaluate(() => {
    window.bookPages.deafen();
  });
