// Every browser test that one browser cannot pass, with the reason. There is no other place for one, and no silent skip.
//
// A test on this list still runs and has to fail. When it passes one day, because the browser has learned it, it turns red
// until its line is gone: ./test.ts does that. Only one that hangs does not run, because it would use up its whole time.
// ./exceptions.test.ts refuses a line that names no test.
import type { Browser, OtherBrowser } from "./run-settings.ts";

/** One test that some browsers cannot pass. */
interface Exception {
  /** The title of the test, without those of the groups around it. */
  readonly test: string;
  readonly browsers: readonly OtherBrowser[];
  /** Why it cannot be passed there, and what is therefore not known about these browsers. */
  readonly reason: string;
  /** The test waits there for something that never comes, so it is left out and nobody is told when the browser learns it. */
  readonly hangs?: true;
}

/** The list. */
export const EXCEPTIONS: readonly Exception[] = [
  {
    test: "a picture dragged out of the page is refused, and hovers until it is let go",
    browsers: ["webkit"],
    reason:
      "Playwright moved the mouse with the picture, and the browser never answered: once, on GitHub, 2026-12-24. Nobody knows " +
      "whether it always hangs. A link is dragged there, and the kit plays the drop of a picture in every browser.",
    hangs: true,
  },
  {
    test: "a full disk answers STORAGE_FULL, loses nothing, and takes a change that still fits",
    browsers: ["webkit"],
    reason:
      "Only the DevTools protocol of Chromium can make the disk small. How WebKit itself says that the disk is full is not " +
      "known; the test beside it plays the answer that the standard asks for.",
  },
  {
    test: "a full disk answers STORAGE_FULL, loses nothing, and takes a change that still fits",
    browsers: ["firefox"],
    reason:
      "The test makes the disk small through the DevTools protocol of Chromium. Firefox has a setting for that, " +
      "dom.quotaManager.temporaryStorage.fixedLimit, but it holds for the whole browser from its start, and nobody has " +
      "tried yet whether this test can work with it. How Firefox itself says that the disk is full is not known.",
  },
  {
    test: "a disk with too little room answers STORAGE_FULL, keeps nothing half, and takes a file that fits",
    browsers: ["firefox", "webkit"],
    reason:
      "The test makes the disk small through the DevTools protocol, which only Chromium has. How the two others say that " +
      "the disk is full is not known; the kit plays the three refusals of a disk in every browser.",
  },
  {
    test: "a database that the browser itself closed and cleared is opened again",
    browsers: ["firefox", "webkit"],
    reason:
      "Only the DevTools protocol of Chromium can clear a site while a page of it is open. A database that another tab " +
      "deletes is tried in every browser.",
  },
  ...[
    "a finger that is dragged over the page moves nothing",
    "a mouse that selects text beyond the page turns nothing",
  ].map((test): Exception => ({
    test,
    browsers: ["firefox", "webkit"],
    reason:
      "Only the DevTools protocol of Chromium can drag something over a frame that runs no script. So it is not known that " +
      "a drag moves nothing in Safari or in Firefox.",
  })),
];

/**
 * Returns the line for a test in a browser that cannot pass it, or `undefined` when it has to pass.
 *
 * @param titles - The titles of the groups around the test, from the outside to the inside, and then its own.
 */
export function findException(titles: readonly string[], browser: Browser): Exception | undefined {
  return EXCEPTIONS.find(
    ({ test, browsers }) => test === titles.at(-1) && browsers.some((one) => one === browser),
  );
}
