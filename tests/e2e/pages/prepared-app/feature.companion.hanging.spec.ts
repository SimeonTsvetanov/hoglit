// The hedgehog hangs up what the reader gives a place in its room. Where things can be and what is kept of it is tried in
// feature.companion.gifts.spec.ts.
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { namedAs, openShelf, readFor, shelfOf } from "./kept-reading.ts";

const room = (page: Page): Locator => page.locator('[data-screen="companion.room"]');
const button = (page: Page, name: RegExp | string): Locator =>
  room(page).getByRole("button", { name });
const scene = (page: Page): Locator => room(page).locator(".hanging");
const onRug = (page: Page): Locator => room(page).locator(".room-hedgehog");
const picture = (page: Page): Locator => room(page).locator('[data-put="boat-picture"]').first();
const spot = (page: Page, place: string): Locator =>
  room(page).locator(`button[data-place="${place}"]`).first();

const NAMED = namedAs("Quill");

/** Goes into the room, and unwraps the picture with the boat. */
async function takePicture(page: Page): Promise<void> {
  await openShelf(page, [NAMED, readFor(25, 0), readFor(25, 1)]);
  await shelfOf(page).locator("button.companion-hero").click();
  await room(page).locator('button[data-thing="gift"]').click();
  await button(page, "Pull the ribbon").click();
}

test("it leaves its rug with the picture, hangs it up, and comes back", async ({ page }) => {
  await takePicture(page);
  await spot(page, "right-wall-1").click();
  await expect(scene(page)).toHaveAttribute("data-plays");
  await expect(onRug(page)).toBeHidden();
  await expect(picture(page)).toBeHidden();
  await expect(picture(page)).toBeVisible();
  await expect(scene(page)).toHaveCount(0);
  await expect(onRug(page)).toBeVisible();
});

test("a touch ends it, and the picture hangs where it was put", async ({ page }) => {
  await takePicture(page);
  await spot(page, "right-wall-1").click();
  await expect(scene(page)).toHaveAttribute("data-plays");
  await page.keyboard.press("Shift");
  await expect(scene(page)).toHaveCount(0);
  await expect(picture(page)).toBeVisible();
  await expect(onRug(page)).toBeVisible();
});

test("with less motion the picture just hangs there", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await takePicture(page);
  await spot(page, "right-wall-1").click();
  await expect(picture(page)).toBeVisible();
  await expect(scene(page)).toHaveCount(0);
});
