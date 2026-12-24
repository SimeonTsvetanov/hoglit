// What the specs of the reading screen have in common: a shelf with the prepared book, opening it, and tapping its page.
import { readBook, readRecord, type SoundBookName } from "@app/samples";
import type { Page } from "@playwright/test";
import { PREPARED_BOOK } from "../../support/go-to-screen.ts";
import { readerOf, shelfOf, tapAt, waitUntilTapsCount } from "../../support/open-book.ts";
import { expect } from "../../support/test.ts";
import { BOOK_FILE } from "./book-file.ts";

/** The title on the cover. */
export const { title: TITLE } = readRecord(PREPARED_BOOK);

/** Opens the app with one book on its shelf: the prepared one, or another sample. */
export async function openShelfWithBook(
  page: Page,
  book: SoundBookName = PREPARED_BOOK,
): Promise<void> {
  await page.route(BOOK_FILE, (route) => route.fulfill({ body: Buffer.from(readBook(book)) }));
  await page.goto("/reader/");
  await expect(shelfOf(page).locator("[data-book]")).toHaveCount(1);
}

/** Presses the cover and waits until the first page can be read and turned. */
export async function openBook(page: Page, title = TITLE): Promise<void> {
  await shelfOf(page).getByRole("button", { name: title }).click();
  await waitForPage(page);
}

/** Waits until the page of a book can be read and turned, however it was opened, and has its font: that moves the words. */
export async function waitForPage(page: Page): Promise<void> {
  await waitUntilTapsCount(page);
  await expect
    .poll(() => page.evaluate(() => window.readerPage.pageLook().fonts.length))
    .toBeGreaterThan(0);
  await expect.poll(() => wordsOn(page)).not.toBe("");
}

/**
 * Waits until the page has the place on which these words began. A page that is laid out anew begins with the sentence in
 * which the old one began, so some words can stand before them, but no end of a sentence. How far it goes depends on the font.
 */
export const expectPlaceOf = (page: Page, words: string): Promise<void> =>
  expect
    .poll(async () => {
      const now = await wordsOn(page);
      const at = now.indexOf(words.slice(0, 20));
      return at === -1 ? "another page" : now.slice(0, at);
    })
    .not.toMatch(/another page|[.!?]”? [“A-Z]/);

/** Returns the words of the book that can be read now. */
export const wordsOn = (page: Page): Promise<string> =>
  page.evaluate(() => window.readerPage.shownWords());

/** Turns forward so many times, and waits for each page. Returns the words of the last one. */
export async function turnForward(page: Page, times: number): Promise<string> {
  let words = await wordsOn(page);
  for (let turn = 0; turn < times; turn += 1) {
    const before = words;
    await tapAt(page, 0.8);
    await expect.poll(() => wordsOn(page)).not.toBe(before);
    words = await wordsOn(page);
  }
  return words;
}

/** Turns a page while the disk is full, and waits for the note about it. */
export async function turnOnFullDisk(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.readerPage.fillDisk();
  });
  await tapAt(page, 0.8);
  await expect(readerOf(page).getByRole("alert")).toContainText(
    /no space left|няма свободно място/,
  );
}

/** Puts the page in front, or out of sight. A test cannot really hide it: every page of the test browser is in front. */
export const setHidden = (page: Page, isHidden: boolean): Promise<void> =>
  page.evaluate((hidden) => {
    Object.defineProperty(document, "hidden", { configurable: true, value: hidden });
    document.dispatchEvent(new Event("visibilitychange"));
  }, isHidden);
