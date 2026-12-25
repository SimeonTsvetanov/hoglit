// What the specs of the shelf have in common: opening it, filling it, and reading what stands on it.
import type { Locator, Page } from "@playwright/test";
import { expect } from "../../support/test.ts";

/** A book for {@link fillShelf}. */
export type BookToPut = Parameters<typeof window.shelfPage.put>[0][number];

/** Opens the page and waits until the app has drawn its home screen. */
export async function openShelf(page: Page): Promise<Locator> {
  await page.goto("/shelf/");
  await expect(page.getByRole("button", { name: /^(Add book|Добави книга)$/ })).toBeVisible();
  return page.locator('[data-screen="main.shelf"]');
}

/** Lays books into the storage and starts the app again. Returns its home screen. */
export async function fillShelf(page: Page, books: readonly BookToPut[]): Promise<Locator> {
  await openShelf(page);
  await page.evaluate((all) => window.shelfPage.put(all), books);
  const shelf = await openShelf(page);
  await expect(shelf.locator("[data-book]")).toHaveCount(books.length);
  return shelf;
}

/** Returns the id of each book, the one to continue first. */
export function idsOn(shelf: Locator): Promise<readonly (string | undefined)[]> {
  return shelf
    .locator("[data-book]")
    .evaluateAll((books) => books.map((book) => (book as HTMLElement).dataset["book"]));
}
