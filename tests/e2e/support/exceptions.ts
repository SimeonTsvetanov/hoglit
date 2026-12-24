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
  /** The group it stands in. Only needed when another group has a test of the same title. */
  readonly group?: string;
  readonly browsers: readonly OtherBrowser[];
  /** Why it cannot be passed there, and what is therefore not known about these browsers. */
  readonly reason: string;
  /** The test waits there for something that never comes, so it is left out and nobody is told when the browser learns it. */
  readonly hangs?: true;
}

const NO_FAST_WAY =
  "WebKit on Linux has no createSyncAccessHandle: it answers that its backend does not support it, tried in version 2.52 of " +
  "Ubuntu on 2026-12-24. By the tables of MDN, Safari has it since 15.2. So it is not known that Safari keeps a book.";

/** The promises of the kit that keep a file, which the app does in the one way that every supported browser has. */
const KEEPS_A_FILE: readonly string[] = [
  "keeps every byte, under the SHA-256 of them all",
  "reads its source once, in order and at most 4 MB at a time",
  "gives back a part of a file, and the file for the browser",
  "keeps the same bytes once, also when they come at the same time",
  "leaves a file alone that somebody reads while it comes again",
  "still has everything when it is opened again",
  "hands on the failure of a source that cannot be read to its end, and nothing is half kept",
  "takes no file whose size is not true, or whose reading breaks off",
  "removes a file, frees its space and touches no other",
  "counts what an interrupted copy left behind, does not list it, and removes it",
  "begins every name it uses on the device with the internal id",
];

/** The same, outside the kit. */
const KEEPS_A_FILE_TOO: readonly string[] = [
  "a broken private folder fails the kit in the browser too",
  "a file of 300 MB is still there the next day, and its end is read without the rest",
  "two windows that keep the same bytes twice at once keep them once",
  "a worker that does not start answers STORAGE_BLOCKED, and the next file gets a new one",
];

/** Those of them that wait until the first piece is written. */
const WAITS_FOR_A_PIECE: readonly string[] = [
  "takes no copy that is under way for a leftover",
  "what a closed window leaves half copied is removed by the next one",
];

/** The list. */
export const EXCEPTIONS: readonly Exception[] = [
  ...KEEPS_A_FILE.map(
    (test) =>
      ({ test, group: "the private folder", browsers: ["webkit"], reason: NO_FAST_WAY }) as const,
  ),
  ...KEEPS_A_FILE_TOO.map((test) => ({ test, browsers: ["webkit"], reason: NO_FAST_WAY }) as const),
  ...WAITS_FOR_A_PIECE.map(
    (test) => ({ test, browsers: ["webkit"], reason: NO_FAST_WAY, hangs: true }) as const,
  ),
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
];

/**
 * Returns the line for a test in a browser that cannot pass it, or `undefined` when it has to pass.
 *
 * @param titles - The titles of the groups around the test, from the outside to the inside, and then its own.
 */
export function findException(titles: readonly string[], browser: Browser): Exception | undefined {
  return EXCEPTIONS.find(
    ({ test, group, browsers }) =>
      test === titles.at(-1) &&
      (group === undefined || titles.includes(group)) &&
      browsers.some((one) => one === browser),
  );
}
