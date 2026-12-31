// The whole screen in a browser: on a phone always, from the first touch on and whatever happens, and never at a computer.
import type { Page } from "@playwright/test";
import { pick } from "../support/given-files.ts";
import { passFirstRunByHand, shelfOf } from "../support/open-book.ts";
import { PICTURE_BOOK, PICTURE_BOOK_TITLE } from "../support/picture-book.ts";
import { expect, test } from "../support/test.ts";

const hasScreen = (page: Page) => page.evaluate(() => document.fullscreenElement !== null);

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("the first touch takes the whole screen, and it stays through a book and back", async ({
    page,
  }) => {
    await page.goto("/");
    await passFirstRunByHand(page);
    await expect.poll(() => hasScreen(page)).toBe(true);
    // The window of the files needs its touch for itself.
    await pick(page, [PICTURE_BOOK]);
    await shelfOf(page).getByRole("button", { name: PICTURE_BOOK_TITLE }).first().tap();
    await expect(page.locator(".flight")).toHaveCount(0);
    await page.goBack();
    await expect(page.locator('[data-screen="full.reader"]')).toHaveCount(0);
    expect(await hasScreen(page)).toBe(true);
  });

  test("after Back has taken it away, the next touch brings it back", async ({ page }) => {
    await page.goto("/");
    await passFirstRunByHand(page);
    await expect.poll(() => hasScreen(page)).toBe(true);
    // The page keeps the order itself: whatever a test asks a page counts there as a touch.
    await page.evaluate(() => {
      const root = document.documentElement;
      const write = (name: string): void => {
        root.dataset["log"] = `${root.dataset["log"] ?? ""}${name} `;
      };
      document.addEventListener("fullscreenchange", () => {
        write(document.fullscreenElement ? "on" : "off");
      });
      document.addEventListener("pointerup", () => {
        write("touch");
      });
      return document.exitFullscreen(); // what Chrome on Android does with the first Back
    });
    await page.waitForTimeout(1500);
    await page.touchscreen.tap(195, 40);
    await page.waitForTimeout(1000);
    await expect(page.locator("html")).toHaveAttribute("data-log", "off touch on ");
  });
});

test("at a computer the other tabs stay in sight", async ({ page }) => {
  await page.goto("/");
  await passFirstRunByHand(page);
  await page.waitForTimeout(1000);
  expect(await hasScreen(page)).toBe(false);
});
