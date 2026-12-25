// The quiet line, the bars, the bands of the first book, and the contents.
import { readBook } from "@app/samples";
import type { Page } from "@playwright/test";
import { PREPARED_BOOK } from "../../support/go-to-screen.ts";
import {
  readerOf,
  shelfOf,
  tapAt,
  waitOutDoubleTap,
  waitUntilTapsCount,
} from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import { BOOK_FILE } from "./book-file.ts";
import {
  expectPlaceOf,
  openBook,
  openShelfWithBook,
  turnForward,
  waitForPage,
  wordsOn,
} from "./open-book.ts";

/** The button that is the quiet line. */
const lineOf = (page: Page) => readerOf(page).getByRole("button", { name: "Contents and more" });
const contentsOf = (page: Page) => page.locator('[data-screen="sheet.contents"]');
const wordPlaces = (page: Page) => page.evaluate(() => window.readerPage.shownPlaces());

/** Opens the contents from the bars, and waits for its list. */
async function openContents(page: Page): Promise<void> {
  await tapAt(page, 0.5);
  await readerOf(page).getByRole("button", { name: "Contents", exact: true }).click();
  await expect(contentsOf(page).getByRole("heading", { name: "Contents" })).toBeFocused();
  const plate = contentsOf(page).locator(".sheet-panel");
  await expect(plate).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)"); // or the book shines through the list
}

test("the quiet line tells the minutes to the end of the chapter and the per cent of the book", async ({
  page,
}) => {
  await openShelfWithBook(page);
  await openBook(page);
  await expect(lineOf(page)).toContainText(/\d+ minutes? to the end of the chapter.*\D\d%/);
  await openContents(page);
  await contentsOf(page)
    .getByRole("button", { name: /Lobster Quadrille/ })
    .click();
  await expect(lineOf(page)).toContainText(/\D[78]\d%/);
});

test("a tap in the middle shows the bars, the next one hides them, and no word of the page moves", async ({
  page,
}) => {
  await openShelfWithBook(page);
  await openBook(page);
  await turnForward(page, 3);
  const reader = readerOf(page);
  const before = await wordPlaces(page);
  expect(before.length).toBeGreaterThan(20);
  await tapAt(page, 0.5);
  await expect(reader.getByRole("button", { name: "Close" })).toBeVisible();
  await expect(reader.getByText("Down the Rabbit-Hole")).toBeVisible();
  // Nobody has the sheet of this button yet, or it is there with it.
  const hasText = await page.evaluate(() => window.readerPage.hasScreen("sheet.text"));
  await expect(reader.getByRole("button", { name: "Text", exact: true })).toHaveCount(
    hasText ? 1 : 0,
  );
  expect(await wordPlaces(page)).toEqual(before);
  await tapAt(page, 0.5);
  await expect(reader.getByRole("button")).toHaveCount(1); // only the line itself
  expect(await wordPlaces(page)).toEqual(before);
});

test("keys show the bars from the quiet line, and their buttons turn the page both ways", async ({
  page,
}) => {
  await openShelfWithBook(page);
  await openBook(page);
  const first = await turnForward(page, 3);
  await lineOf(page).press("Enter");
  await expect(lineOf(page)).toHaveAttribute("aria-expanded", "true");
  await readerOf(page).getByRole("button", { name: "Next page" }).press("Enter");
  await expect.poll(() => wordsOn(page)).not.toBe(first);
  await readerOf(page).getByRole("button", { name: "Previous page" }).press("Enter");
  await expect.poll(() => wordsOn(page)).toBe(first);
});

test("three bands show once where to tap, let the tap through, and do not come back", async ({
  page,
}) => {
  await page.route(BOOK_FILE, (route) =>
    route.fulfill({ body: Buffer.from(readBook(PREPARED_BOOK)) }),
  );
  await page.goto("/reader/?first");
  await openBook(page);
  const bands = readerOf(page).getByRole("status").filter({ hasText: "Where to tap" });
  await expect(bands).toContainText("BackContents and moreForward");
  await turnForward(page, 1);
  await expect(bands).toHaveCount(0);
  await page.reload(); // as after a kill
  await waitForPage(page);
  await expect(bands).toHaveCount(0);
});

test("the contents mark the chapter that is open, lead to another one, and Back returns to the page before", async ({
  page,
}) => {
  await openShelfWithBook(page);
  await openBook(page);
  const before = await turnForward(page, 3);
  await openContents(page);
  const contents = contentsOf(page);
  await expect(contents.locator("[aria-current]")).toContainText("Down the Rabbit-Hole");
  await expect(contents.locator("[aria-current]")).toContainText(/\d+ min/);
  await contents.getByRole("button", { name: /Mad Tea-Party/ }).click();
  await expect(contents).toHaveCount(0);
  await expect.poll(() => wordsOn(page)).toContain("Mad Tea-Party");

  await waitOutDoubleTap(page);
  await openContents(page);
  await expect(contents.locator("[aria-current]")).toContainText("Mad Tea-Party");
  await expect(contents.locator("[aria-current]")).toBeInViewport();
  await page.goBack(); // closes the sheet
  await expect(contents).toHaveCount(0);
  await page.goBack(); // returns to the page
  await expectPlaceOf(page, before);
  await page.goBack(); // closes the book
  await expect(readerOf(page)).toHaveCount(0);
});

test("the contents show one entry for a book without chapters, and the line counts to its end", async ({
  page,
}) => {
  await openShelfWithBook(page, "magi");
  await shelfOf(page).getByRole("button", { name: "The Gift of the Magi" }).click();
  await waitUntilTapsCount(page); // it begins with a picture
  await expect(lineOf(page)).toContainText("to the end of the book");
  await openContents(page);
  await expect(contentsOf(page).getByRole("listitem")).toHaveCount(1);
});

test("the line below the page is moved with the keys, says where it stands, and Back returns to the page before", async ({
  page,
}) => {
  await openShelfWithBook(page);
  await openBook(page);
  const before = await turnForward(page, 3);
  await tapAt(page, 0.5);
  const place = readerOf(page).getByRole("slider", { name: "Place in the book" });
  await expect(place).toHaveAttribute("aria-valuetext", /Down the Rabbit-Hole/);
  await place.focus();
  await page.keyboard.press("End");
  await expect(place).toHaveAttribute("aria-valuetext", /The Lobster Quadrille|Alice’s Evidence/);
  await expect.poll(() => wordsOn(page)).not.toBe(before);
  await waitForPage(page);
  await page.goBack();
  await expectPlaceOf(page, before);
});

test("the bars lie over the page: they cover its first line at most, and none at its end", async ({
  page,
}) => {
  await openShelfWithBook(page);
  await openBook(page);
  const before = await turnForward(page, 3);
  await tapAt(page, 0.5);
  // A page full of text, which the pages at the front of the book are not.
  await readerOf(page).getByRole("slider", { name: "Place in the book" }).press("PageUp");
  await expect.poll(() => wordsOn(page)).not.toBe(before);
  await waitForPage(page);
  // They slide in, and count from where they rest.
  await readerOf(page).evaluate((reader) =>
    Promise.allSettled(reader.getAnimations({ subtree: true }).map(({ finished }) => finished)),
  );
  const lines = [
    ...new Set((await wordPlaces(page)).map((one) => Number(one.split(",")[1]))),
  ].toSorted((one, other) => one - other);
  expect(lines.length).toBeGreaterThan(15);
  const upper = await readerOf(page).locator(".reader-bar--upper").boundingBox();
  const lower = await readerOf(page).locator(".reader-bar--lower").boundingBox();
  expect(lines[1]).toBeGreaterThanOrEqual((upper?.y ?? NaN) + (upper?.height ?? NaN));
  expect(lines.at(-1)).toBeLessThan(lower?.y ?? NaN);
});
