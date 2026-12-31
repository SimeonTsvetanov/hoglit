// The shelves that a reader makes: from the sheet of a book, with a name; filled, renamed, emptied and removed on their own sheet.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { fillShelf, idsOn, openShelf, plankOf } from "./shelf.ts";

const BOOKS = [
  { id: "alice", title: "Alice", addedAt: 3 },
  { id: "magi", title: "Magi", addedAt: 2 },
  { id: "walden", title: "Walden", addedAt: 1 },
];

const sheet = (page: Page, name: string) => page.locator(`[data-screen="sheet.${name}"]`);

/** Opens the shelves of the reader from the three dots of a book. */
async function chooseFor(page: Page, title: string) {
  await page
    .locator('[data-screen="main.shelf"]')
    .getByRole("button", { name: "More", description: title })
    .first()
    .press("Enter");
  await sheet(page, "book").getByRole("button", { name: "My shelves" }).press("Enter");
  const choose = sheet(page, "choose-own-shelf");
  await expect(choose.getByText(`Where should “${title}” stand?`)).toBeVisible();
  return choose;
}

async function closeBoth(page: Page): Promise<void> {
  await page.keyboard.press("Escape");
  await expect(sheet(page, "choose-own-shelf")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(sheet(page, "book")).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("a new shelf gets a name and the book, and the next book finds it there", async ({ page }) => {
  const shelf = await fillShelf(page, BOOKS);
  const first = await chooseFor(page, "Alice");
  await first.getByRole("textbox", { name: "What is the shelf called?" }).fill("  For the beach ");
  await page.keyboard.press("Enter");
  const made = first.getByRole("checkbox", { name: /^For the beach/ });
  await expect(made).toBeChecked();
  await expect(made).toBeFocused();
  await expect(first.getByRole("status")).toHaveText(
    "“Alice” is on the shelf “For the beach” now.",
  );
  await closeBoth(page);

  const beach = plankOf(shelf, "For the beach");
  await expect.poll(() => idsOn(beach)).toEqual(["alice"]);
  // A new book has a place now, so it is no longer among those that nobody has given one.
  await expect(plankOf(shelf, "New").locator('[data-book="alice"]')).toHaveCount(0);

  const second = await chooseFor(page, "Magi");
  await second.getByRole("checkbox", { name: /^For the beach/ }).press("Enter");
  await expect(second.getByRole("checkbox", { name: /2 books/ })).toBeChecked();
  // The same name again: no second shelf that nobody could tell from the first.
  await second.getByRole("button", { name: "New shelf" }).press("Enter");
  await expect(second.getByRole("textbox")).toBeFocused();
  await second.getByRole("textbox").fill("for the BEACH");
  await second.getByRole("button", { name: "Create" }).press("Enter");
  await expect(second.getByRole("textbox")).toHaveCount(0);
  await expect(second.getByRole("checkbox")).toHaveCount(1);
  await second.getByRole("checkbox").press("Enter");
  await expect(second.getByRole("checkbox")).not.toBeChecked();
  await closeBoth(page);

  const nextDay = await openShelf(page);
  await expect(plankOf(nextDay, "For the beach").locator("[data-book]")).toHaveCount(1);
  await expect(plankOf(nextDay, "New").locator('[data-book="magi"]')).toBeVisible();
});

test("the sheet of a shelf fills it, takes a book out and back, and gives it another name", async ({
  page,
}) => {
  await openShelf(page);
  await page.evaluate(async () => {
    await window.shelfPage.putOwnShelf("s1", "Loved", []);
    await window.shelfPage.putOwnShelf("s2", "For the beach", []);
  });
  const shelf = await fillShelf(page, BOOKS);
  const loved = plankOf(shelf, "Loved");
  await loved.getByRole("button", { name: "Add books" }).press("Enter");
  const fill = sheet(page, "fill-own-shelf");
  for (const title of ["Walden", "Magi", "Alice"]) {
    await fill.getByRole("checkbox", { name: title }).press("Enter");
    await expect(fill.getByRole("checkbox", { name: title })).toBeChecked();
  }
  await page.keyboard.press("Escape");
  await expect.poll(() => idsOn(loved)).toEqual(["alice", "magi", "walden"]);
  await expect(plankOf(shelf, "New").locator("[data-book]")).toHaveCount(0);

  await loved.getByRole("button", { name: "Open the shelf" }).press("Enter");
  const own = sheet(page, "own-shelf");
  await own.getByRole("button", { name: "Take “Magi” off the shelf" }).press("Enter");
  await expect(own.getByRole("button", { name: "Put “Magi” back" })).toBeFocused();
  await expect(loved.locator("[data-book]")).toHaveCount(2);
  await page.keyboard.press("Enter");
  await expect.poll(() => idsOn(loved)).toEqual(["alice", "magi", "walden"]);

  await own.getByRole("button", { name: "Rename" }).press("Enter");
  const name = own.getByRole("textbox", { name: "What is the shelf called?" });
  await expect(name).toHaveValue("Loved");
  await name.fill("For the beach");
  await page.keyboard.press("Enter");
  await expect(own).toContainText("You already have a shelf with this name.");
  await name.fill("Loved most");
  await page.keyboard.press("Enter");
  await expect(own.getByRole("heading", { name: "Loved most" })).toBeVisible();
  await expect(name).toHaveCount(0);
});

test("a removed shelf comes back whole, and its books never go", async ({ page }) => {
  await openShelf(page);
  await page.evaluate(() => window.shelfPage.putOwnShelf("s1", "Loved", ["alice", "magi"]));
  const shelf = await fillShelf(page, BOOKS);
  const open = plankOf(shelf, "Loved").getByRole("button", { name: "Open the shelf" });
  const own = sheet(page, "own-shelf");
  await open.press("Enter");
  await own.getByRole("button", { name: "Remove shelf" }).press("Enter");
  await expect(own).toContainText("Its books are still yours");
  await expect(plankOf(shelf, "Loved")).toHaveCount(0);
  await expect(plankOf(shelf, "New").locator("[data-book]")).toHaveCount(3);
  await own.getByRole("button", { name: "Bring it back" }).press("Enter");
  await expect(own.getByRole("heading", { name: "Loved" })).toBeVisible();
  await expect.poll(() => idsOn(plankOf(shelf, "Loved"))).toEqual(["alice", "magi"]);

  await own.getByRole("button", { name: "Remove shelf" }).press("Enter");
  await expect(own).toContainText("Its books are still yours");
  await page.keyboard.press("Escape");
  const nextDay = await openShelf(page);
  await expect(plankOf(nextDay, "New").locator("[data-book]")).toHaveCount(3);
  await expect(plankOf(nextDay, "Loved")).toHaveCount(0);
});

test("a book that leaves the library leaves the shelves of the reader too", async ({ page }) => {
  await openShelf(page);
  await page.evaluate(() => window.shelfPage.putOwnShelf("s1", "Loved", ["alice", "magi"]));
  const shelf = await fillShelf(page, BOOKS);
  const loved = plankOf(shelf, "Loved");
  await loved.getByRole("button", { name: "More", description: "Alice" }).press("Enter");
  await sheet(page, "book").getByRole("button", { name: "Remove from the library" }).press("Enter");
  await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).press("Enter");
  await expect(loved.locator("[data-book]")).toHaveCount(1);
  await shelf.getByRole("status").getByRole("button", { name: "Undo" }).press("Enter");
  await expect(loved.locator("[data-book]")).toHaveCount(2);
});
