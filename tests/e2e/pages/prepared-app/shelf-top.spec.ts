// After a book is closed the shelf shows its top again, wherever it was left: the book that was just read stands there, and
// the hedgehog. It glides there, and is there at once for a reader who wants less motion.
import { readRecord } from "@app/samples";
import type { Locator, Page } from "@playwright/test";
import { pick, sample } from "../../support/given-files.ts";
import { expect, test } from "../../support/test.ts";
import { SMALL_PHONE, setWindow } from "../../support/windows.ts";
import { openShelf, shelfOf } from "./kept-reading.ts";

const reader = (page: Page): Locator => page.locator('[data-screen="full.reader"]');
const cover = (page: Page): Locator =>
  shelfOf(page).getByRole("button", { name: readRecord("alice").title });
/** What scrolls on the shelf. */
const scrolled = (page: Page): Locator => shelfOf(page).locator(".screen-content");
const scrollTop = (page: Page): Promise<number> =>
  scrolled(page).evaluate(({ scrollTop: top }) => top);

/** Opens a shelf that is longer than a small phone, with one book, and leaves it scrolled to its end. */
async function openScrolledShelf(page: Page): Promise<void> {
  await setWindow(page, SMALL_PHONE);
  const isThere = page.waitForResponse(/\/book-flights/);
  await openShelf(page, [], { at: "now" });
  await isThere;
  await pick(page, [sample("alice")]);
  await expect(cover(page)).toBeVisible();
  await scrolled(page).evaluate((box) => {
    box.scrollTop = box.scrollHeight;
  });
  expect(await scrollTop(page)).toBeGreaterThan(0);
}

/**
 * Opens the book with the keys, so that nothing scrolls the shelf on the way, and closes it when its page is there.
 *
 * @param before - Called in the moment before the book is closed.
 */
async function readAndClose(page: Page, before: () => Promise<void>): Promise<void> {
  await cover(page).focus({ timeout: 5000 });
  await scrolled(page).evaluate((box) => {
    box.scrollTop = box.scrollHeight;
  });
  expect(await scrollTop(page)).toBeGreaterThan(0);
  await page.keyboard.press("Enter");
  await expect(reader(page).locator('[aria-busy="true"]')).toHaveCount(0);
  await expect(reader(page)).toBeVisible();
  await before();
  await page.goBack();
}

/** Writes down where the shelf stands in each picture from now on, for two seconds. */
async function watchShelf(page: Page): Promise<void> {
  await scrolled(page).evaluate((box) => {
    const tops: number[] = [];
    Object.assign(window, { topsOfTest: tops });
    const until = performance.now() + 2000;
    const look = (): void => {
      tops.push(box.scrollTop);
      if (performance.now() < until) requestAnimationFrame(look);
    };
    look();
  });
}
const watched = (page: Page): Promise<readonly number[]> =>
  page.evaluate(() => (window as unknown as { topsOfTest: number[] }).topsOfTest);

test("a closed book leaves the shelf at its top, and the shelf glides there", async ({ page }) => {
  await openScrolledShelf(page);
  await readAndClose(page, () => watchShelf(page));
  await expect(cover(page)).toBeFocused();
  await expect.poll(() => scrollTop(page)).toBe(0);
  await expect(cover(page)).toBeInViewport({ ratio: 1 });
  const tops = await watched(page);
  const steps = [...new Set(tops)];
  expect(steps, "it never goes back down").toEqual(steps.toSorted((one, other) => other - one));
  expect(steps.length, "it is seen on the way, and does not jump").toBeGreaterThan(4);
});

test("with less motion it is there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openScrolledShelf(page);
  await readAndClose(page, () => watchShelf(page));
  await expect(cover(page)).toBeFocused();
  expect(await scrollTop(page)).toBe(0);
  expect(new Set(await watched(page)).size, "no way in between").toBeLessThanOrEqual(2);
});
