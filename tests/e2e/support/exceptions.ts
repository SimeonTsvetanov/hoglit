// Every browser test that one browser cannot pass, with the reason. There is no other place for one, and no silent skip.
//
// A test on this list still runs and has to fail. When it passes one day, because the browser has learned it, it turns red
// until its line is gone: ./test.ts does that. Only one that hangs does not run, because it would use up its whole time.
// ./exceptions.test.ts refuses a line that names no test.
//
// Below it stands what a browser writes into the console although nothing is wrong. Nobody is told when such a line is no
// longer needed, so look at each of them with a new version of its browser.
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

/** The first list: tests. */
export const EXCEPTIONS: readonly Exception[] = [
  {
    test: "Back takes the whole screen away, and the next touch brings it back",
    browsers: ["firefox", "webkit"],
    reason:
      "Playwright can make only Chromium a phone whose page takes the whole screen. Whether Firefox on Android ends it with " +
      "the first Back is not known; an iPhone has no such choice.",
  },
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
    "a finger that is dragged over a frame that hears nothing moves nothing",
    "two fingers zoom in over the page, and a tap then has the right place",
    "two fingers zoom in over a frame that hears nothing, and a tap then has the right place",
    "a mouse that selects text beyond the page turns nothing",
    ...["the frame of this browser", "a frame that hears nothing"].flatMap((frame) => [
      `in ${frame} a word that is held has a handle at each side, and the browser selects nothing`,
      `in ${frame} a handle has more letters or fewer, to both sides and over lines`,
      `in ${frame} a handle that is drawn past the other one changes its side`,
      `in ${frame} a finger that goes on without letting go takes whole words`,
      `in ${frame} a tap ends it, and the handles go`,
      `in ${frame} a finger that holds no word is no tap`,
      `in ${frame} a turn and another size of the window end it`,
    ]),
    "a mouse that is dragged across the page over a frame that hears nothing is no tap",
    "a mouse that is dragged a little to the side over a frame that hears nothing is no tap",
    "a mouse that is dragged a little down over a frame that hears nothing is no tap",
    "a mouse that is dragged from a frame that hears nothing to a text of the app selects none of it",
    "a file from the desktop that is dropped on the frame of this browser arrives, and nothing is opened",
    "a file from the desktop that is dropped on a frame that hears nothing arrives, and nothing is opened",
  ].map((test): Exception => ({
    test,
    browsers: ["firefox", "webkit"],
    reason:
      "Only the DevTools protocol of Chromium can drag, hold or zoom over a frame that runs no script, or drop a file from " +
      "outside. So none of this is known of Safari or Firefox; book-pages/dragging.spec.ts plays the events of a dropped " +
      "file in every browser.",
  })),
  {
    test: "a break of paper begins a page, in the sheets and in the elements",
    browsers: ["firefox"],
    reason:
      "Firefox 162 begins no new column where a style asks for one (its bug 1675322; the word `column` is missing in MDN's " +
      "compatibility data 8.1.14 too). A heading that the book wants on a new page stands there below the text before it. A new " +
      "file of the book begins a new page in every browser.",
  },
];

/** An error that a browser writes into the console, or tells the page, although nothing is wrong. */
interface HarmlessComplaint {
  readonly browser: OtherBrowser;
  /** The end of the address of the test page. On any other page the same words still fail the test. */
  readonly page: string;
  readonly text: RegExp;
  readonly reason: string;
}

/** The second list: complaints. Keep it as short as it is: what stands here is heard in no test of that page any more. */
const HARMLESS_COMPLAINTS: readonly HarmlessComplaint[] = [
  {
    browser: "webkit",
    page: "/book-pages/",
    text: /^Refused to apply a stylesheet because .+ in the style-src directive /,
    reason:
      "WebKit 27.2 says so of each `style` attribute in a chapter that is only read, by `DOMParser`, before it is cleaned: the " +
      "policy of the page holds there too. The styles reach the book by a script, which it allows. That nothing is refused " +
      "in the frame of the book itself is asked in every browser by pages/book-pages/walls.spec.ts.",
  },
  {
    browser: "webkit",
    page: "/book-pages/",
    text: /^ResizeObserver loop completed with undelivered notifications\.$/,
    reason:
      "The engine lays a chapter out anew when its text has changed its height, and fitting a table can change that height by a " +
      "few pixels once more. The browser then tells of the second change one frame later, and says so with this error. " +
      "WebKitGTK 2.52.6 did it for a table of 90 rows and came to rest after that frame, with the same pages.",
  },
];

/** Tells whether an error of a page is one of {@link HARMLESS_COMPLAINTS}. */
export function isHarmless(text: string, address: string, browser: Browser): boolean {
  return HARMLESS_COMPLAINTS.some(
    (one) => one.browser === browser && address.endsWith(one.page) && one.text.test(text),
  );
}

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
