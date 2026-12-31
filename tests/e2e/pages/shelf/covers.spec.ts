// The covers of the shelf: from the file, or drawn when it has none that can be shown.
import type { Locator } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { type BookToPut, fillShelf, plankOf } from "./shelf.ts";

const COVER = { width: 200, height: 300, number: 1 };

test("a cover that is no picture gives way to a drawn one", async ({ page }) => {
  const shelf = await fillShelf(page, [
    { id: "walden", title: "Walden", cover: { ...COVER, isDamaged: true } },
  ]);
  await expect(shelf.locator(".drawn-cover")).toContainText("Walden");
  await expect(shelf.locator("[data-book] img")).toHaveCount(0);
});

test("every cover is of one size, and a long title stands on it in smaller letters", async ({
  page,
}) => {
  const long = "Снежанка И Седемте Джуджета _ Детски Приказки На Български";
  const shelf = await fillShelf(page, [
    { id: "short", title: "Walden" },
    { id: "long", title: long, isAudio: true },
    { id: "picture", title: "Magi", cover: COVER },
  ]);
  const covers = shelf.locator("[data-book] .library-cover");
  await expect(covers).toHaveCount(3);
  const sizes = await covers.evaluateAll((all) =>
    all.map((one) => `${String(one.clientWidth)} × ${String(one.clientHeight)}`),
  );
  expect(new Set(sizes).size, sizes.join(", ")).toBe(1);
  const words = shelf.locator('[data-book="long"] .drawn-cover-title');
  expect(await words.evaluate(standsOnCover)).toBe(true);
});

/** Runs in the page. Says whether a title lies inside its cover, above the dots. */
function standsOnCover(title: Element): boolean {
  const cover = title.closest(".library-cover")?.getBoundingClientRect();
  const { right, bottom } = title.getBoundingClientRect();
  return cover !== undefined && right < cover.right && bottom < cover.bottom - 40;
}

declare global {
  interface Window {
    /** The addresses of pictures that the page has made and not given back. */
    openAddresses: Set<string>;
  }
}

test("a cover that leaves the page gives its address back, so its picture can go", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.openAddresses = new Set();
    const [create, revoke] = [URL.createObjectURL.bind(URL), URL.revokeObjectURL.bind(URL)];
    URL.createObjectURL = (blob) => {
      const address = create(blob);
      window.openAddresses.add(address);
      return address;
    };
    URL.revokeObjectURL = (address) => {
      window.openAddresses.delete(address);
      revoke(address);
    };
  });
  const books = ["alice", "magi"].map((id, number): BookToPut => ({
    id,
    title: id,
    cover: { ...COVER, number },
  }));
  const shelf = await fillShelf(page, books);
  const openAddresses = () => page.evaluate(() => [...window.openAddresses].toSorted());
  const shownAddresses = () =>
    shelf
      .locator("[data-book] img")
      .evaluateAll((images) => images.map((image) => (image as HTMLImageElement).src).toSorted());
  await expect(shelf.locator("[data-book] img")).toHaveCount(2);
  const [atFirst] = await shownAddresses();
  // It moves to the top, where another component draws it.
  await page.evaluate(() => window.shelfPage.read("alice", 0.5));
  await expect(shelf.locator("section[data-book] img")).toHaveCount(1);
  expect(atFirst).toBeDefined();
  expect(await openAddresses()).toEqual(await shownAddresses());
});

test("in the window of a computer the book to continue and the others stand on one line down the middle", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1536, height: 834 });
  await page.emulateMedia({ reducedMotion: "reduce" }); // or the covers would still be on their way up
  const shelf = await fillShelf(page, [
    { id: "read", title: "Magi", place: { progress: 0.4, movedAt: 9 } },
    { id: "second", title: "Garden", addedAt: 8 },
    { id: "third", title: "Walden", addedAt: 7 },
  ]);
  const boxOf = async (part: Locator) =>
    (await part.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
  const read = await boxOf(shelf.locator(".library-continue"));
  const first = await boxOf(plankOf(shelf, "New").locator(".library-place"));
  const last = await boxOf(shelf.locator('[data-book="third"]'));
  const hedgehog = await boxOf(page.locator(".companion-hero-hedgehog"));
  // As much is free on the left as on the right.
  expect(Math.abs(read.x + read.width / 2 - 768)).toBeLessThan(1);
  expect(Math.abs((first.x + last.x + last.width) / 2 - 768)).toBeLessThan(1);
  expect(Math.abs(hedgehog.x + hedgehog.width / 2 - 768)).toBeLessThan(3); // a drawing: the eye sees no less
  expect(first.y).toBeGreaterThan(read.y + read.height);
  expect(Math.abs(last.y - first.y)).toBeLessThan(1);
});

test("a row with more covers than fit begins at its left edge, and is pulled sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1536, height: 834 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const shelf = await fillShelf(
    page,
    Array.from({ length: 12 }, (_, index) => ({
      id: `book-${String(index)}`,
      title: `Book ${String(index)}`,
      addedAt: 20 - index,
    })),
  );
  const row = plankOf(shelf, "New").getByRole("list");
  await row.scrollIntoViewIfNeeded();
  // The cover that adds a book is the first of them.
  await expect(row.locator(".library-place")).toBeInViewport({ ratio: 1 });
  await expect(row.locator('[data-book="book-11"]')).not.toBeInViewport({ ratio: 1 });
  await row.locator('[data-book="book-11"] button').first().focus();
  await expect(row.locator('[data-book="book-11"]')).toBeInViewport({ ratio: 1 });
});
