// Proves that our `test` hears a page that complains: each of these tests has to fail, and Playwright checks that.
import { test } from "../../support/test.ts";

test.beforeEach(async ({ page }) => {
  await page.goto("/bad-screens/");
  // From here on, so that a page that does not open is still an error.
  test.fail();
});

test("an error in the console fails the test", async ({ page }) => {
  const heard = page.waitForEvent("console");
  await page.evaluate(() => {
    console.error("on purpose");
  });
  await heard;
});

test("an error that nobody caught fails the test", async ({ page }) => {
  const heard = page.waitForEvent("pageerror");
  await page.evaluate(() => {
    setTimeout(() => {
      throw new Error("on purpose");
    });
  });
  await heard;
});

test("a file that does not load fails the test", async ({ page }) => {
  // Not for the console, where Firefox writes nothing about it.
  const heard = page.waitForResponse("**/missing.png");
  await page.evaluate(() => {
    document.body.append(Object.assign(new Image(), { src: "/missing.png" }));
  });
  await heard;
});
