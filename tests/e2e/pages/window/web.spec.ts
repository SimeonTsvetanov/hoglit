// What only the web body meets: a browser without the foldable APIs, events that bring nothing new, and a page that slept
// in the browser's cache.
import { expect, test } from "../../support/test.ts";
import { OPEN_FOLD, setWindow } from "../../support/windows.ts";

const HALF_OPEN = { ...OPEN_FOLD, posture: "halfOpen" } as const;

test("a browser without the foldable APIs has a flat window without a hinge", async ({ page }) => {
  await page.addInitScript(() => {
    // Hides both as an older browser does: they are not there at all.
    Reflect.deleteProperty(window, "viewport");
    Reflect.deleteProperty(Navigator.prototype, "devicePosture");
  });
  await setWindow(page, HALF_OPEN);
  await page.goto("/window/");
  await expect
    .poll(() => page.evaluate(() => window.readWindow()))
    .toEqual({ width: 841, height: 673, posture: "flat" });
});

test("a second event for the same change calls nobody and keeps the object", async ({ page }) => {
  await page.goto("/window/");
  expect(await page.evaluate(() => window.repeatResize())).toEqual({
    isSameObject: true,
    calls: 0,
  });
});

test("a page that Back brings out of the cache sees what happened to the window meanwhile", async ({
  playwright,
  launchOptions,
  baseURL,
}) => {
  // Playwright turns the cache off, so that every page of a test starts anew.
  const browser = await playwright.chromium.launch({
    ...launchOptions,
    ignoreDefaultArgs: ["--disable-back-forward-cache"],
  });
  const page = await browser.newPage({ baseURL: baseURL ?? "" });
  // Only the posture changes: a new size would tell the page by itself, with a resize.
  await setWindow(page, OPEN_FOLD);
  await page.goto("/window/");
  await page.evaluate(() => {
    window.readWindow();
    window.addEventListener("pageshow", ({ persisted }) => {
      document.title = persisted ? "slept" : "loaded";
    });
  });
  await page.goto("/layers/");
  await setWindow(page, HALF_OPEN);
  await page.goBack({ waitUntil: "commit" });
  await expect(page).toHaveTitle("slept");
  expect(await page.evaluate(() => window.readWindow())).toEqual(HALF_OPEN);
  await browser.close();
});
