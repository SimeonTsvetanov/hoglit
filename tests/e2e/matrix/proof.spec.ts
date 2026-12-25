// Proves the screen checks: each one finds the fault it is for on a screen that is wrong on purpose, no other check
// blames that screen, none blames a sound one, and what they find turns a test red.
import type { Locator, Page } from "@playwright/test";
import { MODULES } from "../../../app/src/modules.ts";
import { listScreens } from "../../../app/src/shell/layers/index.ts";
import { Button } from "../../../app/src/shell/look/index.ts";
import { expect, test } from "../support/test.ts";
import { setWindow } from "../support/windows.ts";
import { MAIN_ACTION } from "./browser/targets.ts";
import { openScreen, SMALLEST_WINDOW } from "./open-screen.ts";
import { PROOFS } from "./proofs.ts";
import { runChecks } from "./run-checks.ts";
import { loadBrowserChecks, SCREEN_CHECKS, type ScreenCheckName } from "./screen-checks.ts";

/** Opens a test page that shows one screen, ready to be checked. */
async function openTestPage(page: Page, address: string): Promise<Locator> {
  await setWindow(page, SMALLEST_WINDOW.shape);
  await page.goto(address);
  await loadBrowserChecks(page);
  const screen = page.locator("[data-screen]:not([hidden])");
  await expect(screen).toBeVisible();
  return screen;
}

/** Runs every check on a screen. Gives only the checks that found something. */
async function findFaults(
  screen: Locator,
): Promise<Readonly<Partial<Record<ScreenCheckName, readonly string[]>>>> {
  const found: Partial<Record<ScreenCheckName, readonly string[]>> = {};
  for (const [name, check] of Object.entries(SCREEN_CHECKS)) {
    const faults = await check(screen);
    if (faults.length > 0) found[name as ScreenCheckName] = faults; // because the names are the keys of SCREEN_CHECKS
  }
  return found;
}

for (const { check, screen, says, also = [] } of PROOFS) {
  test(`${check} finds what is wrong with ${screen}`, async ({ page }) => {
    const found = await findFaults(await openTestPage(page, `/bad-screens/#main.${screen}`));
    const names = Object.keys(found).filter((name) => !also.some((one) => one === name));
    expect(names, JSON.stringify(found)).toEqual([check]);
    expect(found[check]).toHaveLength(1);
    expect(found[check]?.[0]?.slice(0, says.length)).toBe(says);
  });
}

test("a line of a book that something covers is found on the real reading screen", async ({
  page,
}) => {
  const reader = await openScreen(page, { name: "full.reader", window: SMALLEST_WINDOW });
  await loadBrowserChecks(page);
  expect(await SCREEN_CHECKS.covered(reader)).toEqual([]);
  await reader.evaluate((screen) => {
    const bar = document.createElement("div");
    bar.className = "bar-on-purpose";
    bar.style.cssText = "position: absolute; inset: 60% 0 auto; block-size: 20px; background: gold";
    screen.append(bar);
  });
  expect(await SCREEN_CHECKS.covered(reader)).toEqual([
    expect.stringContaining("The page of the book lies under div.bar-on-purpose."),
  ]);
});

test("a sound screen that looks suspicious passes every check", async ({ page }) => {
  expect(await findFaults(await openTestPage(page, "/sound-screen/"))).toEqual({});
});

test("every check but the last leaves the screen as it found it", async ({ page }) => {
  const screen = await openTestPage(page, "/sound-screen/");
  await screen.evaluate((element) => {
    element.scrollTop = 150;
  });
  const describeState = () =>
    screen.evaluate((element) => ({
      scrolled: element.scrollTop,
      focus: document.activeElement?.localName,
      style: document.documentElement.style.fontSize,
      extraStyles: document.adoptedStyleSheets.length,
    }));
  const before = await describeState();
  for (const [name, check] of Object.entries(SCREEN_CHECKS)) {
    if (name === "keyboard") continue;
    await check(screen);
    expect(await describeState(), name).toEqual(before);
  }
});

test("a check waits until a short movement is over", async ({ page }) => {
  const screen = await openTestPage(page, "/sound-screen/");
  const found = await screen.evaluate((element) => {
    // At its beginning the whole screen stands left of the window, where `cut` would blame all of it.
    element.animate({ transform: ["translateX(-100%)", "none"] }, 300);
    return window.runBrowserCheck("cut", element);
  });
  expect(found).toEqual([]);
});

test("what a check finds turns the test red", async ({ page }) => {
  const screen = await openTestPage(page, "/bad-screens/#main.pale-text");
  // From here on, so that a page that does not open is still an error.
  test.fail();
  await runChecks({ contrast: SCREEN_CHECKS.contrast }, screen, "on purpose");
});

test("every check has a proof, and every bad screen is one", async ({ page }) => {
  expect(new Set(PROOFS.map(({ check }) => check))).toEqual(new Set(Object.keys(SCREEN_CHECKS)));
  await page.goto("/bad-screens/");
  const screens = await page
    .locator("[data-screen]")
    .evaluateAll((all) => all.map((one) => one.getAttribute("data-screen")?.replace("main.", "")));
  expect(screens).toEqual(PROOFS.map(({ screen }) => screen));
});

test("the matrix finds the screens of the app", () => {
  // An empty list would make no test, and no test is never red.
  expect(listScreens(MODULES)).toContain("main.shelf");
});

test("the check of the targets knows the main action of the app", () => {
  const drawn = Button({ kind: "main" });
  expect(drawn).toHaveProperty("props.className", expect.stringContaining(MAIN_ACTION.slice(1)));
});
