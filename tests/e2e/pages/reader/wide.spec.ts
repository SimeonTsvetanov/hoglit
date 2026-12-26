// A book in a window with room for two pages: a tablet, an open Fold, a computer.
import type { Page } from "@playwright/test";
import { readerOf } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import { OPEN_FOLD, PHONE, setWindow } from "../../support/windows.ts";
import {
  expectPlaceOf,
  openBook,
  openShelfWithBook,
  turnForward,
  waitForPage,
} from "./open-book.ts";

const LYING_TABLET = { width: 1280, height: 800, hinge: undefined, posture: "flat" } as const;

/** Returns from where to where the words on the page stand, a pair for each half of the window that has some. */
const halves = (page: Page) =>
  page.evaluate(() => {
    const lefts = window.readerPage.shownPlaces().map((place) => Number(place.split(",")[0]));
    const middle = innerWidth / 2;
    return [lefts.filter((x) => x < middle), lefts.filter((x) => x >= middle)]
      .filter((half) => half.length > 0)
      .map((half) => ({ from: Math.min(...half), to: Math.max(...half) }));
  });

test("a lying tablet shows two pages, and the reader can have one, no wider than 960", async ({
  page,
}) => {
  await setWindow(page, LYING_TABLET);
  await openShelfWithBook(page);
  await openBook(page);
  await turnForward(page, 3);
  expect(await halves(page)).toHaveLength(2);

  await page.evaluate(() => {
    window.readerPage.openText();
  });
  const columns = page.getByRole("group", { name: "Pages side by side" });
  await columns.getByRole("button", { name: "One" }).click();
  await page.keyboard.press("Escape");
  // One text in the middle: its first words stand to the right of where the left page began, and its last ones go on.
  await expect
    .poll(async () => {
      const [first, last] = await halves(page);
      return (last?.to ?? Infinity) - (first?.from ?? 0);
    })
    .toBeLessThan(960);
});

test("on an open Fold that tells of no hinge one page of text fills the window, and two can be chosen", async ({
  page,
}) => {
  const width = 823;
  await setWindow(page, { width, height: 700, hinge: undefined, posture: "flat" });
  await openShelfWithBook(page);
  await openBook(page);
  await turnForward(page, 3);
  const text = await page.evaluate(() => {
    const rects = window.readerPage.shownPlaces().map((place) => Number(place.split(",")[0]));
    return { from: Math.min(...rects), to: Math.max(...rects) };
  });
  expect(text.from).toBeLessThan(30);
  expect(text.to).toBeGreaterThan(width - 120); // where the last word of a line begins
  await page.evaluate(() => {
    window.readerPage.openText();
  });
  const columns = page.getByRole("group", { name: "Pages side by side" });
  await columns.getByRole("button", { name: "Two" }).click();
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await halves(page))[1]?.from).toBeGreaterThan(width / 2 + 20);
});

test("on an open Fold no word lies on the hinge, and folded the page has the same place", async ({
  page,
}) => {
  await setWindow(page, OPEN_FOLD);
  await openShelfWithBook(page);
  await openBook(page);
  const words = await turnForward(page, 3);
  const [left, right] = await halves(page);
  expect(left?.to).toBeLessThan(410);
  expect(right?.from).toBeGreaterThanOrEqual(430);
  // The bars keep to the right page.
  await readerOf(page).locator(".reader-line").press("Enter");
  for (const bar of await readerOf(page).locator(".reader-bar").all()) {
    expect((await bar.boundingBox())?.x).toBeGreaterThanOrEqual(430);
  }

  await setWindow(page, PHONE);
  await expect(page.locator("main")).toHaveAttribute("data-pages", "1");
  await expectPlaceOf(page, words);
  await setWindow(page, OPEN_FOLD);
  await expect(page.locator("main")).toHaveAttribute("data-pages", "2");
  await expectPlaceOf(page, words);
});

test("the sides can be swapped, and stay so after a restart", async ({ page }) => {
  await setWindow(page, LYING_TABLET);
  await openShelfWithBook(page);
  await openBook(page);
  const openText = () =>
    page.evaluate(() => {
      window.readerPage.openText();
    });
  const sheet = page.locator('[data-screen="sheet.text"]');
  await openText();
  await expect(sheet).toHaveAttribute("data-page", "right");
  await sheet.getByRole("button", { name: "On the left" }).click();
  await expect(sheet).toHaveAttribute("data-page", "left");
  await expect(readerOf(page)).toHaveAttribute("data-page", "right");
  await page.waitForTimeout(300); // the sides are swapped at once, and written a moment later
  await page.reload();
  await waitForPage(page);
  await openText();
  await expect(sheet).toHaveAttribute("data-page", "left");
});
