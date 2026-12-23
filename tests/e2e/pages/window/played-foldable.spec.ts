// Holds the foldable that the tests play in Firefox and WebKit against the one that Chromium plays by itself. In Chromium a
// test can have both, so what differs is found here and not in a browser that has no hinge to compare with.
import type { WindowShape } from "@app/platform/window";
import { WINDOW_KIT } from "@app/platform/window/kit";
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { devTools, playwrightAlone, type WindowTools } from "../../support/window-tools.ts";
import { PHONE, TEST_WINDOWS } from "../../support/windows.ts";

/** What the page gets to know about a window, through `platform.window` and from the browser itself. */
async function readEverything(
  page: Page,
  { setWindow, takePicture }: WindowTools,
  shape: WindowShape,
) {
  await setWindow(page, shape);
  await page.goto("/window/");
  // Chromium tells a new page of its posture only a moment after it has opened.
  await expect.poll(() => page.evaluate(() => window.readWindow())).toEqual(shape);
  const inPage = await page.evaluate(() => ({
    size: [
      document.documentElement.clientWidth,
      document.documentElement.clientHeight,
      devicePixelRatio,
    ],
    queries: ["horizontal", "vertical"].flatMap((axis) =>
      [": 1", ": 2", ":2"].map(
        (count) => matchMedia(`(${axis}-viewport-segments${count})`).matches,
      ),
    ),
    // `Window` has no `viewport` yet in the types of TypeScript 7.1.
    segments: (
      window as unknown as { viewport: { segments: readonly DOMRect[] } }
    ).viewport.segments.map(({ x, y, width, height }) => [x, y, width, height]),
  }));
  return { ...inPage, picture: (await takePicture(page)).toString("base64") };
}

for (const { name, shape } of TEST_WINDOWS) {
  test(`the ${name} is the same window through the DevTools and through Playwright alone`, async ({
    page,
    context,
  }) => {
    const real = await readEverything(page, devTools, shape);
    const played = await readEverything(await context.newPage(), playwrightAlone, shape);
    expect(played).toEqual(real);
  });
}

for (const { promise } of WINDOW_KIT) {
  test(`the web window on a played foldable ${promise}`, async ({ page }) => {
    await page.exposeFunction("reshape", (shape: WindowShape) =>
      playwrightAlone.setWindow(page, shape),
    );
    await playwrightAlone.setWindow(page, PHONE);
    await page.goto("/window/");
    await page.evaluate((one) => window.runWindowPromise(one), promise);
  });
}

for (const query of [
  "(device-posture: folded)",
  "not (horizontal-viewport-segments: 2)",
  "(vertical-viewport-segments: 2) and (max-width: 1px)",
]) {
  test(`the played foldable refuses a question it was not taught: ${query}`, async ({ page }) => {
    await playwrightAlone.setWindow(page, PHONE);
    await page.goto("/window/");
    await expect(page.evaluate((it) => matchMedia(it).matches, query)).rejects.toThrow(
      `The played foldable cannot answer "${query}".`,
    );
  });
}

test("a page that opened without a window says so when it is given one", async ({ page }) => {
  await page.goto("/window/");
  await expect(playwrightAlone.setWindow(page, PHONE)).rejects.toThrow(
    "Call setWindow before page.goto.",
  );
});
