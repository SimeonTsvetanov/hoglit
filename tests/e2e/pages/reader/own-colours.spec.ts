// The page of two colours that the reader makes: seen at once in the sample and on the book, with a word of warning when the
// letters are hard to read, and the same in Settings.
import type { Locator, Page } from "@playwright/test";
import { waitOutDoubleTap, readerOf } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import { expectPlaceOf, openBook, openShelfWithBook, turnForward } from "./open-book.ts";

const textSheet = (page: Page): Locator => page.locator('[data-screen^="sheet.text"]');
const picker = (page: Page): Locator => page.locator('[data-screen="sheet.own-colours"]');
const paperOf = (page: Page): Promise<string> =>
  page.evaluate(() => window.readerPage.pageLook().paper);

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openShelfWithBook(page);
});

test("colours are made with the keys, warn when they are hard to read, offer better ones, and stay", async ({
  page,
}) => {
  await openBook(page);
  const words = await turnForward(page, 4);
  await page.evaluate(() => {
    window.readerPage.openText();
  });
  await textSheet(page).getByRole("button", { name: "Yours", exact: true }).click();
  const lightness = picker(page).getByRole("slider", { name: "Lightness" });
  await lightness.press("Home");
  await expect(lightness).toHaveAttribute("aria-valuetext", "0 %");
  await expect.poll(() => paperOf(page)).toBe("rgb(0, 0, 0)");
  await expect(readerOf(page).locator('[data-page-colour="own"]').first()).toBeAttached();
  await expect(picker(page).getByRole("status").first()).toContainText("at least 4.5 : 1");

  await picker(page).getByRole("button", { name: "Use the nearest that read well" }).click();
  await expect(picker(page).getByText("at least 4.5 : 1")).toHaveCount(0);
  await picker(page).getByRole("button", { name: "Letters" }).click();
  await lightness.press("End");
  const hue = picker(page).getByRole("slider", { name: "Colour" });
  await picker(page).getByRole("button", { name: "Page" }).click();
  await hue.fill("215");
  await expect(hue).toHaveAttribute("aria-valuetext", "blue");
  await lightness.fill("20");
  await expect.poll(() => paperOf(page)).toMatch(/^rgb\((\d+), (\d+), (\d+)\)$/);
  await expectPlaceOf(page, words);
  await page.keyboard.press("Escape");

  // One of ours, and back again.
  const own = textSheet(page).getByRole("button", { name: "Yours", exact: true });
  await expect(own).toHaveAttribute("aria-pressed", "true");
  const chosen = await paperOf(page);
  await waitOutDoubleTap(page); // "Sepia" lies where "Page" was pressed a moment ago
  await textSheet(page).getByRole("button", { name: "Sepia" }).click();
  await expect.poll(() => paperOf(page)).toBe("rgb(241, 223, 192)");
  await own.click();
  await expect.poll(() => paperOf(page)).toBe(chosen);

  await page.goto("/reader/");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect.poll(() => paperOf(page).catch(() => "")).toBe(chosen);
});

test("in Settings the same sheets show a sample in the place of the book", async ({ page }) => {
  await page.goto("/reader/#main.settings");
  await page.getByRole("button", { name: /^Look of the page/ }).click();
  const sample = (sheet: Locator): Locator => sheet.locator(".reader-sample");
  await expect(sample(textSheet(page))).toBeVisible();
  await textSheet(page).getByRole("button", { name: "Night" }).click();
  await expect(sample(textSheet(page))).toHaveCSS("background-color", "rgb(16, 11, 19)");
  await textSheet(page).getByRole("button", { name: "Yours", exact: true }).click();
  await expect(sample(picker(page))).toHaveCSS("color", /^rgb\(20\d, 19\d, 18\d\)$/);
  await picker(page).getByRole("slider", { name: "Lightness" }).press("End");
  await expect(sample(picker(page))).toHaveCSS("background-color", "rgb(255, 255, 255)");
});

test("Settings offer what is for two pages only in a window that has room for them", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/reader/#main.settings");
  const reading = page.getByRole("region", { name: "Reading", exact: true });
  const columns = reading.getByRole("group", { name: "Pages side by side" });
  await expect(columns).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(reading.getByRole("button", { name: /^Look of the page/ })).toBeVisible();
  await expect(columns).toHaveCount(0);
});
