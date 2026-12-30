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

/** A row shows so many books (planks.tsx). The others stand behind its arrow, see {@link showAll}. */
const IN_A_ROW = 12;

/** Lays books into the storage and starts the app again. Returns its home screen, with the books that its rows show. */
export async function fillShelf(page: Page, books: readonly BookToPut[]): Promise<Locator> {
  await openShelf(page);
  await page.evaluate((all) => window.shelfPage.put(all), books);
  const shelf = await openShelf(page);
  await expect(
    shelf.locator("[data-book]").nth(Math.min(books.length, IN_A_ROW) - 1),
  ).toBeVisible();
  return shelf;
}

/** Returns one plank of the shelf by its name. */
export const plankOf = (shelf: Locator, name: string): Locator =>
  shelf.getByRole("region", { name, exact: true });

/** Opens a plank into all of its books, in rows below each other. */
export const showAll = (shelf: Locator, name: string): Promise<void> =>
  plankOf(shelf, name).getByRole("button", { name: "Show all" }).press("Enter");

/** Returns the id of each book, the one to continue first. */
export function idsOn(shelf: Locator): Promise<readonly (string | undefined)[]> {
  return shelf
    .locator("[data-book]")
    .evaluateAll((books) => books.map((book) => (book as HTMLElement).dataset["book"]));
}
