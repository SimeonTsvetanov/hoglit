// The renderer keeps every promise of the renderer kit in a real browser.
import { RENDERER_KIT } from "@app/core/contracts/kit";
import { expect, test } from "../../support/test.ts";
import { openPage } from "./open-page.ts";

test.describe("the renderer of engine.pages", () => {
  for (const { promise } of RENDERER_KIT) {
    test(promise, async ({ page }) => {
      // Without the policy, because it would hide a fault of the renderer.
      await openPage(page, { hasPolicy: false });
      await page.evaluate((name) => window.bookPages.runPromise(name, "real"), promise);
    });
  }
});

// Without this test a runner that never ran a promise would look the same as a renderer that keeps them all.
test("a renderer without walls fails the kit in the browser too", async ({ page }) => {
  await openPage(page, { hasPolicy: false });
  const run = page.evaluate(() =>
    window.bookPages.runPromise(
      "runs no script of a book, and asks no address for anything",
      "broken",
    ),
  );
  await expect(run).rejects.toThrow(/should be \[\], but is .*escaped: script/);
});
