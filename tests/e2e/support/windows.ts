// The windows the app is tested in, and how a test gives one to a page and takes a picture of it, in every browser.
import type { WindowShape } from "@app/platform/window";
import type { Page } from "@playwright/test";
import { devTools, playwrightAlone, type WindowTools } from "./window-tools.ts";

/** One window the app is tested in. */
export interface TestWindow {
  /** Read as a part of the name of a test. */
  readonly name: string;
  readonly shape: WindowShape;
  /** How many pages the app has to show in it. */
  readonly pageCount: 1 | 2;
}

const flat = (width: number, height: number): WindowShape => ({
  width,
  height,
  hinge: undefined,
  posture: "flat",
});

/** The smallest phone that the app is made for. */
export const SMALL_PHONE: WindowShape = flat(320, 568);

/** An upright phone: one page. */
export const PHONE: WindowShape = flat(390, 844);

/** A Fold fully open: two pages, with the hinge between them. */
export const OPEN_FOLD: WindowShape = {
  width: 841,
  height: 673,
  hinge: { runs: "down", start: 410, size: 20 },
  posture: "flat",
};

/** The same Fold half open on a table: two pages, and the hinge runs across both. */
export const FOLD_ON_TABLE: WindowShape = {
  width: 673,
  height: 841,
  hinge: { runs: "across", start: 410, size: 20 },
  posture: "halfOpen",
};

/** The windows in which every screen is checked. A new one is a new line. */
export const TEST_WINDOWS: readonly TestWindow[] = [
  { name: "smallest phone", shape: SMALL_PHONE, pageCount: 1 },
  { name: "phone", shape: PHONE, pageCount: 1 },
  { name: "large phone", shape: flat(430, 932), pageCount: 1 },
  { name: "open Fold", shape: OPEN_FOLD, pageCount: 2 },
  { name: "Fold on a table", shape: FOLD_ON_TABLE, pageCount: 2 },
  { name: "tablet", shape: flat(820, 1180), pageCount: 2 },
  { name: "lying tablet", shape: flat(1280, 800), pageCount: 2 },
  { name: "monitor", shape: flat(1700, 1000), pageCount: 2 },
];

/** Only Chromium has the DevTools protocol, and only there can the browser itself have a hinge. */
const toolsFor = (page: Page): WindowTools =>
  page.context().browser()?.browserType().name() === "chromium" ? devTools : playwrightAlone;

/**
 * Gives the page this window. Resolves when the browser has it; the page may hear of it a moment later. The first time
 * before the page is opened: ./played-foldable.ts cannot get into an open one.
 *
 * @example
 * await setWindow(page, OPEN_FOLD);
 * await page.goto("/app/");
 * await expect(page.locator("main")).toHaveAttribute("data-pages", "2");
 */
export function setWindow(page: Page, shape: WindowShape): Promise<void> {
  return toolsFor(page).setWindow(page, shape);
}

/** Takes a picture of the window as it stands. `page.screenshot()` could first give the page another window. */
export function takePicture(page: Page): Promise<Buffer> {
  return toolsFor(page).takePicture(page);
}
