// The shelf while somebody reads: what the reading screen sends moves the books on it.
import { expect, test } from "../../support/test.ts";
import { fillShelf, idsOn, openShelf } from "./shelf.ts";

const BOOKS = [
  { id: "alice", title: "Alice", addedAt: 1 },
  { id: "walden", title: "Walden", addedAt: 2, place: { progress: 0.1, movedAt: 10 } },
  { id: "magi", title: "Magi", addedAt: 3 },
];

test("the book that is read moves to the top, and a finished one leaves the place", async ({
  page,
}) => {
  const shelf = await fillShelf(page, BOOKS);
  const continued = shelf.locator("section[data-book]");
  await expect(continued).toContainText("Walden");
  await expect(continued).toContainText("10%");
  expect(await idsOn(shelf)).toEqual(["walden", "magi", "alice"]);

  await page.evaluate(() => window.shelfPage.read("alice", 0.42));
  await expect(continued).toContainText("Alice");
  await expect(continued).toContainText("42%");
  expect(await idsOn(shelf)).toEqual(["alice", "walden", "magi"]);

  await page.evaluate(() => {
    window.shelfPage.finish("alice");
  });
  await expect(continued).toContainText("Walden");
  await expect(shelf.locator('[data-book="alice"]')).toContainText("Finished");
  // It is kept, and not only shown.
  const nextDay = await openShelf(page);
  await expect(nextDay.locator("section[data-book]")).toContainText("Walden");
  await expect(nextDay.locator('[data-book="alice"]')).toContainText("Finished");
});
