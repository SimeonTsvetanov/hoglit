// The hedgehog carries a book that is taken off the shelf out of the window, and brings it back with "Undo". What the shelf does
// with such a book is tried in ../shelf/removing.spec.ts.
import type { Locator, Page } from "@playwright/test";
import { type FileToPick, pick } from "../../support/given-files.ts";
import { waitOutDoubleTap } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import { openShelf, shelfOf } from "./kept-reading.ts";

const STORY: FileToPick = {
  name: "The Little Boat.txt",
  mimeType: "",
  buffer: Buffer.from("The boat went home over the long sea."),
};
const carrier = (page: Page): Locator => page.locator(".opening");
const atHome = (page: Page): Locator => shelfOf(page).locator(".companion-hero-hedgehog");
const story = (page: Page): Locator =>
  shelfOf(page).locator("[data-book]", { hasText: "The Little Boat" });

/** Puts the story on the shelf, and waits until what the hedgehog does with it is there and at rest. */
async function openShelfWithStory(page: Page): Promise<void> {
  const isThere = page.waitForResponse(/\/book-flights/);
  await openShelf(page, [], { at: "now" });
  await isThere;
  await pick(page, [STORY]);
  await expect(story(page)).toBeVisible();
  await expect(page.locator(".bringing-card, .flight")).toHaveCount(0, { timeout: 8000 });
}

async function takeAway(page: Page): Promise<void> {
  await shelfOf(page).getByRole("button", { name: "More" }).click();
  await waitOutDoubleTap(page);
  await page
    .locator('[data-screen="sheet.book"]')
    .getByRole("button", { name: "Remove from the library" })
    .click();
  await waitOutDoubleTap(page);
  await page
    .locator('[data-screen="alert.remove-book"]')
    .getByRole("button", { name: "Remove" })
    .click();
}

test("it carries the book away, and sits in its boat again", async ({ page }) => {
  await openShelfWithStory(page);
  await takeAway(page);
  await expect(carrier(page)).toBeAttached();
  await expect(atHome(page)).toBeHidden();
  await expect(shelfOf(page).getByRole("button", { name: "Undo" })).toBeVisible();
  await expect(carrier(page)).toHaveCount(0);
  await expect(atHome(page)).toBeVisible();
  await expect(story(page)).toHaveCount(0);
});

test("Undo brings the book back, and a touch ends the way at once", async ({ page }) => {
  await openShelfWithStory(page);
  await takeAway(page);
  await shelfOf(page).getByRole("button", { name: "Undo" }).click();
  await expect(carrier(page)).toBeAttached();
  // Its place is there already, and its cover is still with the hedgehog.
  const cover = story(page).locator("[id^='cover-'] > *").first();
  await expect(story(page)).toBeVisible();
  await page.keyboard.press("Shift");
  await expect(carrier(page)).toHaveCount(0);
  await expect(cover).toHaveCSS("opacity", "1");
  await expect(atHome(page)).toBeVisible();
});

test("with less motion the book is simply gone", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openShelfWithStory(page);
  await takeAway(page);
  await expect(story(page)).toHaveCount(0);
  await expect(carrier(page)).toHaveCount(0);
  await expect(atHome(page)).toBeVisible();
});
