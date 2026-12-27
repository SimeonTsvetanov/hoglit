// The covers of the shelf: from the file, or drawn when it has none that can be shown.
import { expect, test } from "../../support/test.ts";
import { type BookToPut, fillShelf } from "./shelf.ts";

const COVER = { width: 200, height: 300, number: 1 };

test("a cover that is no picture gives way to a drawn one", async ({ page }) => {
  const shelf = await fillShelf(page, [
    { id: "walden", title: "Walden", cover: { ...COVER, isDamaged: true } },
  ]);
  await expect(shelf.locator(".library-drawn")).toContainText("Walden");
  await expect(shelf.locator("[data-book] img")).toHaveCount(0);
});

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

test("in the window of a computer the first covers stand beside the book to continue, in line with it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1536, height: 730 });
  await page.emulateMedia({ reducedMotion: "reduce" }); // or the covers would still be on their way up
  const shelf = await fillShelf(page, [
    { id: "read", title: "Magi", place: { progress: 0.4, movedAt: 9 } },
    { id: "second", title: "Garden", addedAt: 8 },
    { id: "third", title: "Walden", addedAt: 7 },
  ]);
  const boxOf = async (id: string) => {
    const box = await shelf.locator(`[data-book="${id}"]`).boundingBox();
    return box ?? { x: 0, y: 0, width: 0, height: 0 };
  };
  const [read, second, third] = [await boxOf("read"), await boxOf("second"), await boxOf("third")];
  expect(Math.abs(second.y - read.y)).toBeLessThan(2);
  expect(second.x).toBeGreaterThan(read.x + read.width);
  // The next row begins at the same edge, below both.
  expect(Math.abs(third.x - read.x)).toBeLessThan(2);
  expect(third.y).toBeGreaterThan(second.y + second.height);
  expect(third.y).toBeGreaterThan(read.y + read.height);
});
