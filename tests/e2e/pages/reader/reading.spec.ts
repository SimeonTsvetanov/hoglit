// A book from its cover to its pages and back: turning, the place, the ways out.
import { readerOf, shelfOf, tapAt, waitOutDoubleTap } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import {
  expectPlaceOf,
  openBook,
  openShelfWithBook,
  setHidden,
  TITLE,
  turnForward,
  turnOnFullDisk,
  waitForPage,
  wordsOn,
} from "./open-book.ts";

test.beforeEach(async ({ page }) => {
  await openShelfWithBook(page);
});

test("a tap at 80 % turns forward and one at 10 % back, each in the next frame, and one in the middle turns nothing", async ({
  page,
}) => {
  await openBook(page);
  const first = await turnForward(page, 3); // into a chapter that goes on for some pages
  await page.evaluate(() => window.readerPage.turnedInNextFrame.splice(0));
  const next = await turnForward(page, 1);
  expect(next).not.toBe(first);
  await tapAt(page, 0.1);
  await expect.poll(() => wordsOn(page)).toBe(first);
  await tapAt(page, 0.5);
  await expect
    .poll(() => page.evaluate(() => window.readerPage.turnedInNextFrame))
    .toEqual([true, true, false]);
  expect(await wordsOn(page)).toBe(first);
});

test("closed, killed and opened again, the book begins with the same sentence", async ({
  page,
}) => {
  await openBook(page);
  const words = await turnForward(page, 4);
  await page.goBack();
  await expect(readerOf(page)).toHaveCount(0);
  await page.reload();
  await shelfOf(page).getByRole("button", { name: "Continue" }).click();
  await waitForPage(page);
  await expectPlaceOf(page, words);
});

test("From the start opens the first page, and the sheet of the book leads back to the place", async ({
  page,
}) => {
  await openBook(page);
  const first = await wordsOn(page);
  const words = await turnForward(page, 9);
  const openSheet = async (): Promise<void> => {
    await page.goBack();
    await expect(readerOf(page)).toHaveCount(0);
    await shelfOf(page).getByRole("button", { name: "More" }).press("Enter");
  };
  const row = (name: RegExp) =>
    page.locator('[data-screen="sheet.book"]').getByRole("button", { name });
  await openSheet();
  await row(/^From the start.*You can come back to \d+%/).press("Enter");
  await waitForPage(page);
  expect(await wordsOn(page)).toBe(first);

  await openSheet();
  await row(/^Back to \d+%/).press("Enter");
  await waitForPage(page);
  await expectPlaceOf(page, words);
});

test("a page that is loaded again while a book is open, as for a new version, comes back to the same sentence", async ({
  page,
}) => {
  await openBook(page);
  const words = await turnForward(page, 3);
  await page.reload(); // in the same moment, without a rest in which something could be saved late
  await waitForPage(page);
  await expectPlaceOf(page, words);
});

test("a place that a full disk refused is said, and kept when the page is hidden", async ({
  page,
}) => {
  await openBook(page);
  await turnOnFullDisk(page);
  await page.evaluate(() => {
    window.readerPage.freeDisk();
  });
  expect(await page.evaluate(() => window.readerPage.keptPlace())).toBeUndefined();
  await setHidden(page, true);
  await expect.poll(() => page.evaluate(() => window.readerPage.keptPlace())).not.toBeUndefined();
  await expect(readerOf(page).getByRole("alert")).toHaveCount(0);
});

test("Escape, Back and Close lead back to the cover, also with the focus inside the book", async ({
  page,
}) => {
  const cover = shelfOf(page).getByRole("button", { name: TITLE });
  const waysOut = [
    () => page.keyboard.press("Escape"),
    () => page.goBack(),
    // The tap in the middle has shown the bars.
    () => readerOf(page).getByRole("button", { name: "Close" }).click(),
  ];
  for (const leave of waysOut) {
    await openBook(page);
    await tapAt(page, 0.5); // which brings the focus into the frame
    await leave();
    await expect(readerOf(page)).toHaveCount(0);
    await expect(cover).toBeFocused();
    await waitOutDoubleTap(page);
  }
  expect(new URL(page.url()).hash).toBe("");
});

test("the way out leads to the cover also when reading has moved the book to the top", async ({
  page,
}) => {
  await openBook(page);
  await turnForward(page, 1);
  await expect(shelfOf(page).locator(".library-continue")).toHaveCount(1); // below the book that is still open
  await page.keyboard.press("Escape");
  await expect(shelfOf(page).getByRole("button", { name: TITLE })).toBeFocused();
});

test("a screen reader hears which book is open, and Tab stops only where the focus can be seen", async ({
  page,
}) => {
  await openBook(page);
  await expect(readerOf(page).getByRole("heading", { name: TITLE })).toBeFocused();
  expect(await page.evaluate(() => window.readerPage.frameName())).toBe(TITLE);
  await page.keyboard.press("Tab");
  await expect(readerOf(page).getByRole("button", { name: "Contents and more" })).toBeFocused();
});

test("a double tap on the cover opens the book and turns no page", async ({ page }) => {
  await shelfOf(page).getByRole("button", { name: TITLE }).dblclick();
  await waitForPage(page);
  expect(await page.evaluate(() => window.readerPage.keptPlace())).toBeUndefined();
});

test("the book that was read stands on top of the shelf, with the share that is read", async ({
  page,
}) => {
  await openBook(page);
  await turnForward(page, 2);
  await page.keyboard.press("Escape");
  const toContinue = shelfOf(page).locator(".library-continue");
  await expect(toContinue.getByRole("heading", { name: TITLE })).toBeVisible();
  await expect(toContinue.getByText(/^\d+ ?%$/)).toBeVisible();
});

test("the reading screen, the pages and the engine load with the first book, and not with the shelf", async ({
  page,
}) => {
  const loaded = new Set<string>();
  page.on("request", (request) => {
    const part = /\/(reader-screen|open-pages|opener)-[^/]*\.js$/.exec(request.url())?.[1];
    if (part !== undefined) loaded.add(part);
  });
  await page.reload();
  await expect(shelfOf(page).getByRole("button", { name: TITLE })).toBeVisible();
  expect([...loaded]).toEqual([]);
  await openBook(page);
  expect([...loaded].toSorted()).toEqual(["open-pages", "opener", "reader-screen"]);
});
