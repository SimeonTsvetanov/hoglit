// What every screen has to pass at every test window, look, language and text size (docs/PLAN.md §8).
// ../README.md says how to add a check and how to read what it finds.
import type { Locator, Page } from "@playwright/test";
import { takePicture } from "../support/windows.ts";
import type { BrowserCheckName } from "./browser/browser-checks.ts";

/**
 * Looks at one open screen and says in words what is wrong with it and what to do. An empty list is good.
 *
 * It leaves the screen as it found it, all but `keyboard`, which closes it with Escape and therefore runs last.
 */
export type ScreenCheck = (screen: Locator) => Promise<readonly string[]>;

/** Checks of what is drawn. They run again at every text size, because larger letters move everything. */
export const DRAWING_CHECKS = {
  cut: inBrowser("cut"),
  covered: inBrowser("covered"),
  contrast: inBrowser("contrast"),
  targets: inBrowser("targets"),
  // TODO(T-17): `axe`, one more file here that hands `screen.page()` to AxeBuilder of @axe-core/playwright with the tags
  // wcag2a, wcag2aa, wcag21a, wcag21aa and wcag22aa. The package is under MPL-2.0, which Moni has to accept by name
  // first (scripts/licences/policy.ts). Until then it is run by hand: ../README.md, "Not checked here".
} as const satisfies Readonly<Record<string, ScreenCheck>>;

/** Checks of what a screen does by itself, with keys, and when letters grow. They run once in every window, in this order. */
export const BEHAVIOUR_CHECKS = {
  rest: inBrowser("rest"),
  focusRing: inBrowser("focusRing"),
  textSize: inBrowser("textSize"),
  keyboard: inBrowser("keyboard"),
} as const satisfies Readonly<Record<string, ScreenCheck>>;

/** All of them. */
export const SCREEN_CHECKS = { ...DRAWING_CHECKS, ...BEHAVIOUR_CHECKS } as const;

/** Names one check. */
export type ScreenCheckName = keyof typeof SCREEN_CHECKS;

/** Runs a check inside the page. The page needs `loadBrowserChecks` first. */
function inBrowser(name: BrowserCheckName): ScreenCheck {
  return (screen) =>
    screen.evaluate((element, check) => window.runBrowserCheck(check, element), name);
}

/** Gives an open page the checks of ./browser, and to them the camera and the keyboard of the test. */
export async function loadBrowserChecks(page: Page): Promise<void> {
  await page.exposeFunction("takePngOfWindow", async () =>
    (await takePicture(page)).toString("base64"),
  );
  await page.exposeFunction("pressKey", (key: string) => page.keyboard.press(key));
  await page.addScriptTag({ url: "/browser-checks.js", type: "module" });
}
