// A page of the app as far as the open screens go: a made-up browser and the history that listens to it.
import { expect } from "vitest";
import type { HeldBackScreen, ScreenName } from "../feature.ts";
import { sortByLayer } from "../lay-out-screens.ts";
import { readScreens } from "../history-entries.ts";
import {
  keyOf,
  NO_BOOK,
  type OpenScreen,
  withoutBooks,
  withoutRepeats,
  writeAddress,
} from "../open-screen.ts";
import { createScreenHistory, type ScreenHistory } from "../screen-history.ts";
import { MadeUpBrowser } from "./made-up-browser.ts";

/** The browser, for what a reader does to it, and the open screens. */
export interface OpenPage {
  readonly browser: MadeUpBrowser;
  readonly screens: ScreenHistory;
}

/** A book that is not on the shelf. */
export const LOST_BOOK = "lost";
/** All that are not there. Every other id is. */
export const LOST_BOOKS: ReadonlySet<string> = new Set([LOST_BOOK, NO_BOOK]);

/**
 * Starts the history of a page, as `openFirstScreen` does: with `asked`, or with what the history says.
 *
 * @param heldBack - The screen that the app has not opened by itself. It is not among `asked`.
 */
export function start(
  browser: MadeUpBrowser,
  asked: readonly OpenScreen[] = readScreens(browser.window),
  heldBack?: HeldBackScreen,
): ScreenHistory {
  const tidy = (screens: readonly OpenScreen[]) => sortByLayer(withoutRepeats(screens));
  const named = tidy(asked);
  const first = withoutBooks(named, LOST_BOOKS);
  return createScreenHistory({
    browser: browser.window,
    first,
    isBookMissing: first.length < named.length,
    heldBack,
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

/** The open screens in short, from bottom to top: `full.reader:a1` is one with a book. */
export const keysOf = (screens: ScreenHistory): readonly string[] =>
  screens.current().screens.map(keyOf);

/**
 * Expects these screens to be open, each in short as in {@link keysOf}, the address to name them without their books, and
 * the entry of the history to know those.
 */
export function expectOpen({ browser, screens }: OpenPage, ...keys: readonly string[]): void {
  expect(keysOf(screens)).toEqual(keys);
  expect(readScreens(browser.window).map(keyOf)).toEqual(keys);
  expect(browser.address).toBe(writeAddress(screens.current().screens));
  expect(browser.address).not.toContain(":");
}
