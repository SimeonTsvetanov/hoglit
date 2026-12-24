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
