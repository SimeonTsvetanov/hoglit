// The web body keeps the promises of the window kit, in a browser whose window the test reshapes.
import type { WindowShape } from "@app/platform/window";
import { WINDOW_KIT } from "@app/platform/window/kit";
import { test } from "../../support/test.ts";
import { PHONE, setWindow } from "../../support/windows.ts";

for (const { promise } of WINDOW_KIT) {
  test(`the web window ${promise}`, async ({ page }) => {
    await page.exposeFunction("reshape", (shape: WindowShape) => setWindow(page, shape));
    // Before the page opens: in Firefox and WebKit the played foldable cannot get into an open one.
    await setWindow(page, PHONE);
    await page.goto("/window/");
    await page.evaluate((one) => window.runWindowPromise(one), promise);
  });
}
