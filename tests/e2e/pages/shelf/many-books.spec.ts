// 500 books whose covers come from the real storage: no piece of work of the page is long enough to hold up a frame, and a
// page that is turned does not draw them all again.
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { PHONE, setWindow } from "../../support/windows.ts";
import { measureLongestWork } from "./longest-work.ts";
import { type BookToPut, openShelf } from "./shelf.ts";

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
 * Returns how long the shelf, which lies under the open book, works for one turned page, in ms. It is the middle one of five
 * pages: now and then the browser clears up its memory during one of them, and that one says nothing about the shelf.
 */
async function measureTurnedPage(page: Page, shelf: Locator): Promise<number> {
  const read = (percent: number): Promise<void> =>
    page.evaluate((progress) => window.shelfPage.read("book-7", progress), percent / 100);
  const bookToContinue = shelf.locator("section[data-book]");
  await read(10);
  await expect(bookToContinue).toContainText("Book 7");
  // Four times slower stands for a phone (docs/PLAN.md §9.4).
  const devTools = await page.context().newCDPSession(page);
  await devTools.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const times: number[] = [];
  for (const percent of [20, 30, 40, 50, 60]) {
    const time = await measureLongestWork(page, async () => {
      await read(percent);
      await expect(bookToContinue).toContainText(`${String(percent)}%`);
    });
    times.push(time);
  }
  const [, , middle = Infinity] = times.sort((one, other) => one - other);
  return middle;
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
  const opening = await measureLongestWork(page, async () => {
    await openShelf(page);
    await expect(shelf.locator("[data-book]")).toHaveCount(BOOK_COUNT);
  });
  expect(opening, "while it opens").toBeLessThan(50);
  // On a phone 500 books in one go take over a second, and a computer hardly shows it: so the steps are counted too.
  expect(await page.evaluate(() => window.largestStep)).toBeLessThanOrEqual(30);

  // The last one has its name although its picture is far from being opened.
  const last = shelf.getByRole("listitem").last();
  await expect(last.getByRole("img", { name: "Book 0", exact: true })).toBeAttached();
  await expect(last.locator("img")).toHaveCount(0);

  const scrolling = await measureLongestWork(page, () => scrollToEnd(page, shelf));
  expect(scrolling, "while it scrolls").toBeLessThan(50);
  // The covers were really there: one near the end has been read from the storage and drawn.
  const picture = shelf.locator("img").last();
  await expect
    .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);

  // Drawing all 500 again takes 50 to 70 ms here, drawing the one that has moved 11 to 24.
  expect(await measureTurnedPage(page, shelf), "while a page is turned").toBeLessThan(35);
});
