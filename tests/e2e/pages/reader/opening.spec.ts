// What the reader sees while a book opens, and when it does not.
import type { Page } from "@playwright/test";
import { APP_LANGUAGES, type AppLanguage } from "@app/core/contracts";
import { readerOf, shelfOf, waitOutDoubleTap } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import {
  openBook,
  openShelfWithBook,
  TITLE,
  turnForward,
  waitForPage,
  wordsOn,
} from "./open-book.ts";

test.beforeEach(async ({ page }) => {
  await openShelfWithBook(page);
});

const pressCover = (page: Page): Promise<void> =>
  shelfOf(page).getByRole("button", { name: TITLE }).click();

test("a slow book says after a moment that it is on its way, and can be closed", async ({
  page,
}) => {
  await page.evaluate(() => {
    window.readerPage.holdBook();
  });
  await pressCover(page);
  const note = readerOf(page).locator(".reader-opening");
  await expect(note).toHaveText(""); // a word that flashes by would look like a mistake
  await expect(note).toHaveText("Opening…");
  await page.keyboard.press("Escape");
  await expect(readerOf(page)).toHaveCount(0);
  await page.evaluate(() => {
    window.readerPage.releaseBook();
  });
  await openBook(page);
});

test("a book whose file is gone says why, offers another try and the way back", async ({
  page,
}) => {
  await page.evaluate(() => window.readerPage.loseFile());
  await pressCover(page);
  const reader = readerOf(page);
  await expect(reader.getByRole("heading", { name: "The book did not open" })).toBeFocused();
  await expect(reader.getByRole("alert")).toContainText("This file can no longer be read.");
  await reader.getByRole("button", { name: "Try again" }).click();
  await expect(reader.getByRole("alert")).toContainText("This file can no longer be read.");
  await page.evaluate(() => window.readerPage.findFile());
  // With a key: a click so soon after the last one would count as a double tap.
  await reader.getByRole("button", { name: "Try again" }).press("Enter");
  await waitForPage(page);

  await page.evaluate(() => window.readerPage.loseFile());
  await page.keyboard.press("Escape");
  await waitOutDoubleTap(page);
  await pressCover(page);
  await reader.getByRole("button", { name: "Close" }).click();
  await expect(shelfOf(page).getByRole("button", { name: TITLE })).toBeFocused();
});

test("with all engines for texts off a cover is a picture, and a book that was open says why it stays closed", async ({
  page,
}) => {
  await openBook(page);
  // The page is loaded again with the engines off, and the entry of the history still knows the book.
  await page.evaluate(() => {
    const texts = ["chm", "comic", "djvu", "epub", "fb2", "mobi", "office", "pdf", "plain"];
    const off = texts.map((name) => `off=engine.${name}`).join("&");
    history.replaceState(history.state, "", `/reader/?${off}${location.hash}`);
  });
  await page.reload();
  await expect(readerOf(page).getByRole("alert")).toContainText("is switched off");
  await page.keyboard.press("Escape");
  await expect(shelfOf(page).locator("[data-book]")).toHaveCount(1);
  await expect(shelfOf(page).getByRole("button", { name: TITLE })).toHaveCount(0);
});

test("a page that is loaded again while a book opens is no sudden end: the book opens", async ({
  page,
}) => {
  const engine = "**/open-pages-*.js";
  await page.route(engine, () => undefined); // it never comes
  await pressCover(page);
  await expect.poll(() => page.evaluate(() => window.readerPage.isMarked())).toBe(true);
  await page.unroute(engine);
  await page.reload();
  await waitForPage(page);
  await expect(page.getByText("could not be shown")).toHaveCount(0);
});

/** What the note says, and its two buttons. */
const HELD_BACK = {
  en: { says: `“${TITLE}” could not be shown last time`, again: "Try again", close: "Close" },
  bg: { says: `Миналия път „${TITLE}“ не можа да се покаже`, again: "Нов опит", close: "Затвори" },
} as const satisfies Record<AppLanguage, unknown>;

for (const language of APP_LANGUAGES) {
  test.describe(language, () => {
    test.use({ locale: language });
    const { says, again, close } = HELD_BACK[language];

    test("a book that ended the app is not opened again by itself, and the shelf says so with another try", async ({
      page,
    }) => {
      await openBook(page);
      const words = await turnForward(page, 1);
      await page.evaluate(() => window.readerPage.leaveMark());
      await page.reload();
      const note = page.getByRole("status").filter({ hasText: says });
      await expect(note).toBeVisible();
      await expect(readerOf(page)).toHaveCount(0);

      await note.getByRole("button", { name: again }).click();
      await waitForPage(page);
      await expect(note).toHaveCount(0);
      expect(await wordsOn(page)).toBe(words);
      // It was shown this time, so from now on it opens by itself like any other.
      await page.reload();
      await waitForPage(page);
    });

    test("the note goes when it is closed, and does not come back", async ({ page }) => {
      await page.evaluate(() => window.readerPage.leaveMark());
      await page.reload();
      const note = page.getByRole("status").filter({ hasText: says });
      await note.getByRole("button", { name: close }).click();
      await expect(note).toHaveCount(0);
      await page.reload();
      await expect(shelfOf(page).locator("[data-book]")).toBeVisible();
      await expect(note).toHaveCount(0);
    });
  });
}
