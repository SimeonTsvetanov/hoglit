// What the specs of the reading screen have in common: a shelf with the prepared book, opening it, and tapping its page.
import { readBook, readRecord, type SoundBookName } from "@app/samples";
import type { Locator, Page } from "@playwright/test";
import { LONGEST_PAUSE_MS } from "../../../../app/src/shell/layers/index.ts";
import { PREPARED_BOOK } from "../../support/go-to-screen.ts";
import { expect } from "../../support/test.ts";
import { BOOK_FILE } from "./book-file.ts";

/** The title on the cover. */
export const { title: TITLE } = readRecord(PREPARED_BOOK);

/** Returns the shelf, which is always there. */
export const shelfOf = (page: Page): Locator => page.locator('[data-screen="main.shelf"]');
/** Returns the reading screen, which is there only while a book is open. */
export const readerOf = (page: Page): Locator => page.locator('[data-screen="full.reader"]');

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

/** Waits until the page of a book can be read and turned, however it was opened. */
export async function waitForPage(page: Page): Promise<void> {
  await waitUntilTapsCount(page);
  await expect.poll(() => wordsOn(page)).not.toBe("");
}

/** The same for a book that begins with a picture, and so without a word. */
export async function waitUntilTapsCount(page: Page): Promise<void> {
  await expect(readerOf(page).locator('[aria-busy="false"]')).toBeVisible();
  await waitOutDoubleTap(page);
}

/** Waits until the next tap is one of its own and not the second half of a double tap (double-tap.ts). */
export const waitOutDoubleTap = (page: Page): Promise<void> =>
  page.waitForTimeout(LONGEST_PAUSE_MS + 100);

/** Returns the words of the book that can be read now. */
export const wordsOn = (page: Page): Promise<string> =>
  page.evaluate(() => window.readerPage.shownWords());

/** Taps the page of the book at this share of its width, from 0 at the left. */
export async function tapAt(page: Page, across: number): Promise<void> {
  const box = await readerOf(page).locator("[data-book-pages]").boundingBox();
  if (box === null) throw new Error("No book is open, so there is no page to tap.");
  await page.mouse.click(box.x + across * box.width, box.y + box.height / 2);
}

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
