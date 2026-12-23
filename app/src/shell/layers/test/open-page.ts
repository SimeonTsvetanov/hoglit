// A page of the app as far as the open screens go: a made-up browser and the history that listens to it.
import { expect } from "vitest";
import type { ScreenName } from "../feature.ts";
import { sortByLayer } from "../lay-out-screens.ts";
import { createScreenHistory, namesInAddress, type ScreenHistory } from "../screen-history.ts";
import { MadeUpBrowser } from "./made-up-browser.ts";

/** The browser, for what a reader does to it, and the open screens. */
export interface OpenPage {
  readonly browser: MadeUpBrowser;
  readonly screens: ScreenHistory;
}

/** Starts the history of a page, as `openFirstScreen` does: with `asked`, or with what the address names. */
export function start(
  browser: MadeUpBrowser,
  asked: readonly ScreenName[] = namesInAddress(browser.window.location.hash),
): ScreenHistory {
  return createScreenHistory({
    browser: browser.window,
    first: asked,
    tidy: (names) => sortByLayer([...new Set(names)]),
  });
}

/** Opens a page of the app at an address. `asked` are the screens that a module asks for, such as the first run. */
export function open(hash = "", asked?: readonly ScreenName[]): OpenPage {
  const browser = new MadeUpBrowser(hash);
  return { browser, screens: start(browser, asked) };
}

/** Expects these screens to be open, and the address to name them. */
export function expectOpen({ browser, screens }: OpenPage, ...names: readonly ScreenName[]): void {
  expect(screens.current().names).toEqual(names);
  expect(browser.address).toBe(names.length === 0 ? "" : `#${names.join("/")}`);
}
