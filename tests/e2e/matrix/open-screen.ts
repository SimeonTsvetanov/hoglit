// Opens one screen of the app for tests, as a reader would find it.
import type { Locator, Page } from "@playwright/test";
import type { ScreenName } from "../../../app/src/shell/layers/index.ts";
import { expect } from "../support/test.ts";
import { goToScreen } from "../support/go-to-screen.ts";
import { setWindow, TEST_WINDOWS, type TestWindow } from "../support/windows.ts";

/** The test window with the least room. */
export const SMALLEST_WINDOW: TestWindow = TEST_WINDOWS.reduce((one, other) =>
  other.shape.width * other.shape.height < one.shape.width * one.shape.height ? other : one,
);

/** Which screen, and in which window. */
interface ScreenToOpen {
  readonly name: ScreenName;
  readonly window: TestWindow;
}

/**
 * The screens that show how something goes on, so that they are never at rest. They are opened for a reader who wants less motion:
 * there they have to stand as still as any other, and the check "rest" asks that of them.
 */
const NEVER_AT_REST: ReadonlySet<ScreenName> = new Set(["alert.bringing"]);

/** The first screen: the hedgehog greets whoever opens the app there, for two seconds and over everything that is to be measured. */
const GREETS: ScreenName = "main.shelf";

/** The screen whose list grows as one goes on. Whoever walks through it with the Tab key would not come to its end. */
const ENDLESS: ScreenName = "main.free-books";
/** Few of its books have this in their title. */
const FEW_BOOKS = "Holmes";

/** Opens a screen of the app with every module awake, and waits until its words, its part and its fonts are there. */
export async function openScreen(page: Page, { name, window }: ScreenToOpen): Promise<Locator> {
  await setWindow(page, window.shape);
  if (NEVER_AT_REST.has(name) || name === GREETS) {
    await page.emulateMedia({ reducedMotion: "reduce" });
  }
  const screen = await goToScreen(page, { app: "/app/", name });
  if (name === ENDLESS) await lookForFew(screen);
  await waitForFonts(page);
  // Nobody was greeted, and from here on the screen has to stand still by itself.
  if (name === GREETS) await page.emulateMedia({ reducedMotion: "no-preference" });
  await waitForAppearing(screen);
  return screen;
}

/** Makes the endless list a short one, and leaves the focus where the screen has put it. */
async function lookForFew(screen: Locator): Promise<void> {
  const focused = await screen.page().evaluateHandle(() => document.activeElement);
  await screen.locator(".search-field").fill(FEW_BOOKS);
  await expect(screen.locator(".catalogue-end")).toHaveCount(0);
  await focused.evaluate((element) => {
    if (element instanceof HTMLElement) element.focus();
  });
}

/** Longer than anything may move as a screen opens. What goes on after that is for the check "rest" to find. */
const LONGEST_APPEARING_MS = 1000;

/** Waits until all that fades or slides in with the screen stands there: nobody judges the colours of half a screen. */
async function waitForAppearing(screen: Locator): Promise<void> {
  await screen.evaluate(async (element, longest) => {
    const appearing = element
      .getAnimations({ subtree: true })
      .filter(
        ({ playState, effect }) =>
          playState === "running" && Number(effect?.getComputedTiming().endTime) <= longest,
      );
    await Promise.allSettled(appearing.map(({ finished }) => finished));
  }, LONGEST_APPEARING_MS);
}

/** Sets the size of all text, as the browser's own setting does, and waits for the fonts that new letters ask for. */
export async function setTextSize(page: Page, percent: number): Promise<void> {
  await page.evaluate((size) => {
    document.documentElement.style.fontSize = `${String(size)}%`;
  }, percent);
  await waitForFonts(page);
}

async function waitForFonts(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}
