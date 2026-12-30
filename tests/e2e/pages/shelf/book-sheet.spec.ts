// The sheet behind the three dots of a book: on which shelf it stands. How a book begins anew: reader/reading.spec.ts.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { shelfOf } from "../../support/open-book.ts";
import { fillShelf } from "./shelf.ts";

const sheet = (page: Page) => page.locator('[data-screen="sheet.book"]');

/** Opens the sheet of the only book. With a key: a click at once would count as a double tap. */
const openSheet = (page: Page) =>
  shelfOf(page).getByRole("button", { name: "More" }).press("Enter");
const plate = (page: Page, name: string) => sheet(page).getByRole("button", { name, exact: true });
const press = (page: Page, name: string) => plate(page, name).press("Enter");

test("a book is put on the shelf of the finished ones and back, and stays so", async ({ page }) => {
  const shelf = await fillShelf(page, [
    { id: "walden", title: "Walden", authors: ["Thoreau"], place: { progress: 0.4, movedAt: 1 } },
  ]);
  await openSheet(page);
  await expect(sheet(page)).toContainText("Thoreau");
  await expect(sheet(page)).toContainText("40%");
  await press(page, "Finished");
  // How it was, is asked at once; whoever does not say so has finished it all the same.
  await expect(page.locator('[data-screen="sheet.finished-book"]')).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(plate(page, "Finished")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(shelf.locator(".library-continue")).toHaveCount(0);
  await expect(shelf.getByRole("button", { name: "Walden" })).toHaveAccessibleDescription(
    "Finished",
  );

  await openSheet(page);
  await press(page, "Started");
  await expect(plate(page, "Started")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(shelf.locator(".library-continue")).toContainText("Walden");
  await page.reload();
  await expect(shelf.locator(".library-continue")).toContainText("Walden");
});
