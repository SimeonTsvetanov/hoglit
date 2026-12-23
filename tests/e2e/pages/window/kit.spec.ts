// The web body keeps the promises of the window kit, in a browser whose window the test reshapes.
import type { WindowShape } from "@app/platform/window";
import { WINDOW_KIT } from "@app/platform/window/kit";
import { test } from "../../support/test.ts";
import { setWindow } from "../../support/windows.ts";

for (const { promise } of WINDOW_KIT) {
  test(`the web window ${promise}`, async ({ page }) => {
    await page.exposeFunction("reshape", (shape: WindowShape) => setWindow(page, shape));
    await page.goto("/window/");
    await page.evaluate((one) => window.runWindowPromise(one), promise);
  });
}
