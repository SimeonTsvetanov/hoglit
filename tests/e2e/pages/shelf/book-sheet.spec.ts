// The sheet behind the three dots of a book: finished and not finished. How a book begins anew: reader/reading.spec.ts.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { shelfOf } from "../../support/open-book.ts";
import { fillShelf } from "./shelf.ts";

const sheet = (page: Page) => page.locator('[data-screen="sheet.book"]');

/** Opens the sheet of the only book. With a key: a click at once would count as a double tap. */
const openSheet = (page: Page) =>
  shelfOf(page).getByRole("button", { name: "More" }).press("Enter");
const press = (page: Page, row: string) =>
  sheet(page).getByRole("button", { name: row }).press("Enter");

test("a book is marked as finished and as not finished, and stays so", async ({ page }) => {
  const shelf = await fillShelf(page, [
    { id: "walden", title: "Walden", authors: ["Thoreau"], place: { progress: 0.4, movedAt: 1 } },
  ]);
  await openSheet(page);
  await expect(sheet(page)).toContainText("Thoreau");
  await expect(sheet(page)).toContainText("40%");
  await press(page, "Mark as finished");
  await expect(sheet(page).getByText("Finished", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(shelf.locator(".library-continue")).toHaveCount(0);
  await expect(shelf.getByRole("button", { name: "Walden" })).toHaveAccessibleDescription(
    "Finished",
  );

  await openSheet(page);
  await press(page, "Mark as not finished");
  await page.keyboard.press("Escape");
  await expect(shelf.locator(".library-continue")).toContainText("40%");
  await page.reload();
  await expect(shelf.locator(".library-continue")).toContainText("40%");
});
