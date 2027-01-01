// The keys that turn a page (packages/platform/src/keys/).
import type { Page } from "@playwright/test";
import { readerOf, tapAt } from "../../support/open-book.ts";
import { openFromMenu } from "../../support/open-from-menu.ts";
import { expect, test } from "../../support/test.ts";
import {
  expectPlaceOf,
  openBook,
  openShelfWithBook,
  turnForward,
  waitForPage,
  wordsOn,
} from "./open-book.ts";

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

/** Presses the volume key that would turn forward, on a page that stands still, and tells whether the page turned. */
const turnsWithVolume = (page: Page): Promise<boolean> =>
  page.evaluate(async () => {
    const { pressVolume, shownWords } = window.readerPage;
    const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 600));
    await settle();
    const before = shownWords();
    await pressVolume("forward");
    await settle();
    return shownWords() !== before;
  });

test("the volume keys turn what is read in silence, and not while a voice has the book", async ({
  page,
}) => {
  await waitForPage(page);
  expect(await turnsWithVolume(page)).toBe(true);

  await page.evaluate(() => {
    window.readerPage.voice.setPace(10_000); // one sentence lasts for the whole test, so the voice turns no page
  });
  await tapAt(page, 0.5);
  await readerOf(page).getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: /^Read aloud/ }).click();
  const voice = readerOf(page).getByRole("group", { name: "Reading aloud" });
  await expect(voice.getByRole("button", { name: "Pause" })).toBeVisible();
  expect(await turnsWithVolume(page)).toBe(false);
  await voice.getByRole("button", { name: "Pause" }).click();
  expect(await turnsWithVolume(page)).toBe(false);
  await voice.getByRole("button", { name: "Stop reading aloud" }).click();
  expect(await turnsWithVolume(page)).toBe(true);
});

test("the volume keys are left to the volume when Settings say so", async ({ page }) => {
  await openShelfWithBook(page);
  await openFromMenu(page, "Settings");
  const question = page.getByRole("group", { name: "Turn pages with the volume buttons" });
  const answer = (name: string) => question.getByRole("button", { name });
  await expect(answer("Yes")).toHaveAttribute("aria-pressed", "true");
  await answer("No").click();
  await expect(answer("No")).toHaveAttribute("aria-pressed", "true");
  await page.goBack();
  await openBook(page);
  await waitForPage(page);
  expect(await turnsWithVolume(page)).toBe(false);
  const words = await wordsOn(page);
  await page.keyboard.press("PageDown"); // a keyboard turns all the same
  await expect.poll(() => wordsOn(page)).not.toBe(words);
  await page.reload();
  await waitForPage(page);
  expect(await turnsWithVolume(page)).toBe(false); // the choice was kept
});
