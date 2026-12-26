// The hedgehog opens a book that is taken off the shelf: with its clothes, for a second, and in nobody's way.
import { OUTFIT, OUTFIT_ID } from "@app/core/companion";
import { INTERNAL_ID } from "@app/core/contracts";
import { readRecord } from "@app/samples";
import type { Locator, Page } from "@playwright/test";
import { pick, sample } from "../../support/given-files.ts";
import { expect, test } from "../../support/test.ts";
import { type Cell, openShelf, shelfOf } from "./kept-reading.ts";

const CROWNED: Cell = [
  `${INTERNAL_ID}:${OUTFIT.name}:${OUTFIT_ID}`,
  { id: OUTFIT_ID, version: OUTFIT.version, seen: 24, head: "crown" },
];
const opening = (page: Page): Locator => page.locator(".opening");
const reader = (page: Page): Locator => page.locator('[data-screen="full.reader"]');
const cover = (page: Page): Locator =>
  shelfOf(page).getByRole("button", { name: readRecord("alice").title });

/** Opens the shelf with one book, and waits until the hedgehog is there to open it. */
async function openShelfWithBook(page: Page): Promise<void> {
  const isThere = page.waitForResponse(/\/book-opener/);
  await openShelf(page, [CROWNED], { at: "now" });
  await isThere;
  await pick(page, [sample("alice")]);
  await expect(cover(page)).toBeVisible();
}

/** From now on no file is read any further, so that a book stays on its way. */
const holdFiles = (page: Page): Promise<void> =>
  page.evaluate(() => {
    Blob.prototype.arrayBuffer = () => new Promise(() => undefined);
  });

test("it opens the book in its clothes, and is gone when the page is there", async ({ page }) => {
  await openShelfWithBook(page);
  await cover(page).click();
  await expect(opening(page).locator('use[href$="#crown"]')).toBeAttached();
  await expect(opening(page).locator(".opening-front")).toContainText("Alice");
  await expect(opening(page)).toHaveAttribute("aria-hidden", "true");
  await expect(opening(page)).toHaveCount(0);
  await expect(reader(page).locator('[aria-busy="true"]')).toHaveCount(0);
  await expect(shelfOf(page)).toHaveAttribute("inert");
});

test("it waits with the cover in its paws for a book that takes long, and a tap sends it away", async ({
  page,
}) => {
  await openShelfWithBook(page);
  await holdFiles(page);
  await cover(page).click();
  await expect(reader(page)).toBeAttached();
  // Longer than it takes to open a book.
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 2000)));
  await expect(opening(page)).toBeAttached();
  await page.mouse.click(200, 300);
  await expect(opening(page)).toHaveCount(0);
  await expect(reader(page)).toBeAttached();
});

test("Back while it is there leads to the shelf", async ({ page }) => {
  await openShelfWithBook(page);
  await holdFiles(page);
  await cover(page).click();
  await expect(reader(page)).toBeAttached();
  await page.goBack();
  await expect(opening(page)).toHaveCount(0);
  await expect(reader(page)).toHaveCount(0);
  await expect(cover(page)).toBeFocused();
});

test("with less motion the book is there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openShelfWithBook(page);
  await page.evaluate(() => {
    new MutationObserver(() => {
      if (document.querySelector(".flight") !== null) document.title = "moved";
    }).observe(document.body, { childList: true, subtree: true });
  });
  await cover(page).click();
  await expect(reader(page).locator('[aria-busy="true"]')).toHaveCount(0);
  await expect(page).not.toHaveTitle("moved");
});

/** Opens the sheet of the book, and returns it with its button that opens the book. */
async function openSheet(page: Page): Promise<{ readonly sheet: Locator; readonly read: Locator }> {
  await page.getByRole("button", { name: "More" }).click();
  const sheet = page.locator('[data-screen="sheet.book"]');
  const read = sheet.getByRole("button", { name: "Read" });
  await expect(read).toBeVisible();
  return { sheet, read };
}

test("a book that is opened from its sheet opens as well, and the sheet is gone", async ({
  page,
}) => {
  await openShelfWithBook(page);
  const { sheet, read } = await openSheet(page);
  await holdFiles(page);
  await read.click();
  await expect(reader(page)).toBeAttached();
  await expect(sheet).toHaveCount(0);
  // The history has long answered that the sheet is closed, and the hedgehog has not taken that for a Back.
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 600)));
  await expect(opening(page)).toBeAttached();
  await page.goBack();
  await expect(opening(page)).toHaveCount(0);
  await expect(reader(page)).toHaveCount(0);
  await expect(shelfOf(page)).not.toHaveAttribute("inert");
});

test("after a Back before the shelf is out of sight the book stays closed", async ({ page }) => {
  await openShelfWithBook(page);
  const { sheet, read } = await openSheet(page);
  await read.evaluate((button: HTMLElement) => {
    button.click();
    history.back();
  });
  await expect(sheet).toHaveCount(0);
  await expect(opening(page)).toHaveCount(0);
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 400)));
  await expect(reader(page)).toHaveCount(0);
});
