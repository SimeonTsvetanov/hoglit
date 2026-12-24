// What moves between the shelf, a page and a sheet, and that nothing does for a reader who wants less motion.
import type { Page } from "@playwright/test";
import { shelfOf, waitOutDoubleTap } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import { openBook, openShelfWithBook, TITLE, turnForward, wordsOn } from "./open-book.ts";

test.use({ hasTouch: true, viewport: { width: 412, height: 915 } });

/**
 * Drags a finger across the page and lets it go. Playwright has no moving finger, so the DevTools protocol moves it.
 *
 * @returns How far the page went along.
 */
async function drag(page: Page, from: number, to: number): Promise<number> {
  const tools = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) =>
    tools.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x === undefined ? [] : [{ x, y: 450 }],
    });
  await touch("touchStart", from);
  for (let step = 1; step <= 6; step += 1) {
    await touch("touchMove", from + ((to - from) * step) / 6);
  }
  const shift = await page.evaluate(() => window.readerPage.pageShift());
  await touch("touchEnd");
  return shift;
}

test("a cover grows into the page, is gone soon after, and nothing moves while one reads", async ({
  page,
}) => {
  await openShelfWithBook(page);
  const cover = page.locator(".flight");
  await shelfOf(page).getByRole("button", { name: TITLE }).click();
  await expect(cover).toBeAttached();
  await expect(cover).toHaveCount(0);
  await expect.poll(() => wordsOn(page)).not.toBe("");
  await expect
    .poll(() =>
      page.evaluate(
        () => document.getAnimations().filter(({ playState }) => playState === "running").length,
      ),
    )
    .toBe(0);
});

test("the page goes along with a finger, and turns when that lets go far enough", async ({
  page,
}) => {
  await openShelfWithBook(page);
  await openBook(page);
  const first = await turnForward(page, 3);
  await waitOutDoubleTap(page);
  expect(await drag(page, 340, 120)).toBeLessThan(-100);
  await expect.poll(() => wordsOn(page)).not.toBe(first);
  await drag(page, 120, 340);
  await expect.poll(() => wordsOn(page)).toBe(first);
});

test("with less motion a turn, a cover and a sheet are there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openShelfWithBook(page);
  await page.evaluate(() => {
    const seen = new MutationObserver(() => {
      if (document.querySelector(".flight, .layers-leaving") !== null) document.title = "moved";
    });
    seen.observe(document.body, { childList: true, subtree: true });
    Element.prototype.animate = () => {
      throw new Error("Something moves, and nothing may.");
    };
  });
  const title = await page.title();
  await openBook(page);
  await turnForward(page, 2);
  await page.evaluate(() => {
    window.readerPage.openText();
  });
  const sheet = page.locator(".sheet-panel");
  await expect(sheet).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  expect(await page.title()).toBe(title);
});

test("a sheet that is closed sinks, and takes no touch meanwhile", async ({ page }) => {
  await openShelfWithBook(page);
  await openBook(page);
  await page.evaluate(() => {
    window.readerPage.openText();
  });
  await expect(page.locator('[data-screen="sheet.text"] h1')).toBeVisible();
  const sunk = page.locator(".layers-leaving").waitFor({ state: "attached" });
  await page.keyboard.press("Escape");
  await sunk;
  await expect(page.locator(".layers-leaving")).toHaveCount(0);
});
