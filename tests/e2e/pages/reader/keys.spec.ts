// The keys that turn a page (packages/platform/src/keys/).
import { expect, test } from "../../support/test.ts";
import { expectPlaceOf, openBook, openShelfWithBook, turnForward, wordsOn } from "./open-book.ts";

test.beforeEach(async ({ page }) => {
  await openShelfWithBook(page);
  await openBook(page);
});

test("arrows, Space, Page Up and Page Down turn, also with the focus inside the book", async ({
  page,
}) => {
  const first = await turnForward(page, 3);
  for (const [forward, back] of [
    ["ArrowRight", "ArrowLeft"],
    ["PageDown", "PageUp"],
  ] as const) {
    await page.keyboard.press(forward);
    await expect.poll(() => wordsOn(page)).not.toBe(first);
    await page.keyboard.press(back);
    await expect.poll(() => wordsOn(page)).toBe(first);
  }
  // A tap brings the focus into the frame. One in the middle would open the bars, and there Space presses a button.
  const next = await turnForward(page, 1);
  await page.keyboard.press("Space");
  await expect.poll(() => wordsOn(page)).not.toBe(next);
  await page.keyboard.press("Shift+Space");
  await expect.poll(() => wordsOn(page)).toBe(next);
});

test("a key that is held turns one page, and under a sheet none", async ({ page }) => {
  const first = await turnForward(page, 2);
  await page.keyboard.down("ArrowRight");
  await expect.poll(() => wordsOn(page)).not.toBe(first);
  const second = await wordsOn(page);
  for (let repeated = 0; repeated < 5; repeated += 1) await page.keyboard.down("ArrowRight");
  await page.keyboard.up("ArrowRight");
  expect(await wordsOn(page)).toBe(second);

  await page.evaluate(() => {
    window.readerPage.openText();
  });
  await expect(page.locator('[data-screen="sheet.text"] h1')).toBeVisible();
  await page.keyboard.press("PageDown");
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-screen="sheet.text"]')).toHaveCount(0);
  await expectPlaceOf(page, second); // the sheet took one of the two pages for a while
});
