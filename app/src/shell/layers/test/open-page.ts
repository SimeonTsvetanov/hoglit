// A page of the app as far as the open screens go: a made-up browser and the history that listens to it.
import { expect } from "vitest";
import type { ScreenName } from "../feature.ts";
import { sortByLayer } from "../lay-out-screens.ts";
import {
  type OpenScreen,
  readAddress,
  withoutMissingBooks,
  withoutRepeats,
} from "../open-screen.ts";
import { createScreenHistory, type ScreenHistory } from "../screen-history.ts";
import { MadeUpBrowser } from "./made-up-browser.ts";

/** The browser, for what a reader does to it, and the open screens. */
export interface OpenPage {
  readonly browser: MadeUpBrowser;
  readonly screens: ScreenHistory;
}

/** The one book that is not on the shelf. Every other id is. */
export const LOST_BOOK = "lost";
const LOST_BOOKS: ReadonlySet<string> = new Set([LOST_BOOK]);

/** Starts the history of a page, as `openFirstScreen` does: with `asked`, or with what the address names. */
export function start(
  browser: MadeUpBrowser,
  asked: readonly OpenScreen[] = readAddress(browser.window.location.hash),
): ScreenHistory {
  const tidy = (screens: readonly OpenScreen[]) => sortByLayer(withoutRepeats(screens));
  const named = tidy(asked);
  const first = withoutMissingBooks(named, LOST_BOOKS);
  return createScreenHistory({
    browser: browser.window,
    first,
    isBookMissing: first.length < named.length,
    tidy,
    findMissingBooks: () => Promise.resolve(LOST_BOOKS),
  });
}

/** Opens a page of the app at an address. `asked` are the screens that a module asks for, such as the first run. */
export function open(hash = "", asked?: readonly ScreenName[]): OpenPage {
  const browser = new MadeUpBrowser(hash);
  return {
    browser,
    screens: start(
      browser,
      asked?.map((name) => ({ name })),
    ),
  };
}

/**
 * Lets the made-up answer about the books of an address arrive. It waits a few turns of the promises and not for a timer,
 * because the property test does this thousands of times.
 */
export async function answerBooks(): Promise<void> {
  for (let turn = 0; turn < 3; turn += 1) await Promise.resolve();
}

/** Expects these screens to be open, each written as in the address, and the address to name them. */
export function expectOpen({ browser, screens }: OpenPage, ...written: readonly string[]): void {
  const address = written.length === 0 ? "" : `#${written.join("/")}`;
  expect(screens.current().screens).toEqual(readAddress(address));
  expect(browser.address).toBe(address);
}
