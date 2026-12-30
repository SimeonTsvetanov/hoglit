// 500 books whose covers come from the real storage: no piece of work of the page is long enough to hold up a frame, and a
// page that is turned does not draw them all again.
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { PHONE, setWindow } from "../../support/windows.ts";
import { measureLongestWork } from "./longest-work.ts";
import { type BookToPut, openShelf, showAll } from "./shelf.ts";

const BOOK_COUNT = 500;
/** From a small cover of a shop to the largest that publishers give. Every fifth book has none. */
const COVERS = [
  { width: 600, height: 900 },
  { width: 1000, height: 1500 },
  { width: 1200, height: 1800 },
  { width: 1600, height: 2400 },
  undefined,
];
const BOOKS: readonly BookToPut[] = Array.from({ length: BOOK_COUNT }, (_, number) => {
  const cover = COVERS[number % COVERS.length];
  return {
    id: `book-${String(number)}`,
    title: `Book ${String(number)}`,
    addedAt: number,
    // Every one is begun, as on a shelf that is really read: its per cent and its line cost the most to draw.
    place: { progress: 0.5, movedAt: number + 1 },
    ...(cover && { cover: { ...cover, number } }),
  };
});

/** Counts the most books that come into the page between two moments in which the browser can draw. */
async function watchSteps(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.largestStep = 0;
    new MutationObserver((changes) => {
      const added = changes.flatMap(({ addedNodes }) => [...addedNodes]);
      const books = added.reduce(
        (sum, node) =>
          node instanceof Element
            ? sum +
              Number(node.matches("[data-book]")) +
              node.querySelectorAll("[data-book]").length
            : sum,
        0,
      );
      window.largestStep = Math.max(window.largestStep, books);
    }).observe(document, { childList: true, subtree: true });
  });
}

declare global {
  interface Window {
    largestStep: number;
  }
}

/** Scrolls to the last book, as fast as a finger does. */
async function scrollToEnd(page: Page, shelf: Locator): Promise<void> {
  const last = shelf.locator("[data-book]").last();
  await page.mouse.move(200, 300);
  await expect
    .poll(
      async () => {
        await page.mouse.wheel(0, 600);
        return last.evaluate((book) => book.getBoundingClientRect().bottom < window.innerHeight);
      },
      { intervals: [50], timeout: 60_000 },
    )
    .toBe(true);
}

/**
 * Counts the books that are drawn again while something happens. React keeps the properties of an element beside it, and
 * makes new ones each time it draws it. That is how it works inside and no promise, so see that the count is never 0.
 *
 * No time is measured here: how long a page takes depends on the computer more than on the number of books.
 */
async function countDrawnAgain(shelf: Locator, work: () => Promise<void>): Promise<number> {
  const readProperties = (element: Element): readonly unknown[] =>
    [...element.querySelectorAll("[data-book]")].map((book) => {
      const key = Object.keys(book).find((name) => name.startsWith("__reactProps$"));
      return key === undefined ? undefined : (Reflect.get(book, key) as unknown);
    });
  const before = await shelf.evaluateHandle(readProperties);
  await work();
  const after = await shelf.evaluateHandle(readProperties);
  return after.evaluate(
    (now, earlier) => now.filter((properties, at) => properties !== earlier[at]).length,
    before,
  );
}

test("a shelf of 500 books opens and scrolls with no work over 50 ms, and a turned page draws one of them", async ({
  page,
}) => {
  test.setTimeout(120_000); // because 400 covers are drawn and kept first
  await setWindow(page, PHONE);
  await openShelf(page);
  for (let from = 0; from < BOOK_COUNT; from += 50) {
    await page.evaluate((some) => window.shelfPage.put(some), BOOKS.slice(from, from + 50));
  }
  await watchSteps(page);
  const shelf = page.locator('[data-screen="main.shelf"]');
  const open = (): Promise<number> =>
    measureLongestWork(page, async () => {
      await openShelf(page);
      await showAll(shelf, "Started");
      await expect(shelf.locator("[data-book]")).toHaveCount(BOOK_COUNT);
    });
  // The least of three: on a computer that others use too, the same work now and then takes half as long again. Work that is too much
  // is too much each time.
  const openings = [await open(), await open(), await open()];
  expect(Math.min(...openings), `while it opens: ${openings.join(", ")} ms`).toBeLessThan(50);
  // On a phone 500 books in one go take over a second, and a computer hardly shows it: so the steps are counted too.
  expect(await page.evaluate(() => window.largestStep)).toBeLessThanOrEqual(30);

  // The last one has its name although its picture is far from being opened.
  const last = shelf.locator("[data-book]").last();
  await expect(last.getByRole("img", { name: "Book 0", exact: true })).toBeAttached();
  await expect(last.locator("img")).toHaveCount(0);

  const scrolling = await measureLongestWork(page, () => scrollToEnd(page, shelf));
  expect(scrolling, "while it scrolls").toBeLessThan(50);
  // The covers were really there: one near the end has been read from the storage and drawn.
  const picture = shelf.locator("img").last();
  await expect
    .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);

  // The book that is open lies on top of all, and its pages are turned while the shelf stays underneath.
  const read = (percent: number): Promise<void> =>
    page.evaluate((progress) => window.shelfPage.read("book-7", progress), percent / 100);
  const bookToContinue = shelf.locator('section[data-book="book-7"]');
  await read(10);
  await expect(bookToContinue).toContainText("10%");
  const drawnAgain = await countDrawnAgain(shelf, async () => {
    await read(20);
    await expect(bookToContinue).toContainText("20%");
  });
  expect(drawnAgain, "books drawn again when a page is turned").toBe(1);
});
