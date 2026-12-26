// The hedgehog starts a recording that is taken off the shelf, listens to it in its boat, and puts it back.
import { OUTFIT, OUTFIT_ID } from "@app/core/companion";
import { INTERNAL_ID } from "@app/core/contracts";
import type { Locator, Page } from "@playwright/test";
import { pick, recording } from "../../support/given-files.ts";
import { expect, test } from "../../support/test.ts";
import { type Cell, openShelf, shelfOf } from "./kept-reading.ts";

const CROWNED: Cell = [
  `${INTERNAL_ID}:${OUTFIT.name}:${OUTFIT_ID}`,
  { id: OUTFIT_ID, version: OUTFIT.version, seen: 24, head: "crown" },
];
const scene = (page: Page): Locator => page.locator(".listening");
const player = (page: Page): Locator => page.locator('[data-screen="full.player"]');
const bar = (page: Page): Locator => page.getByRole("region", { name: "Now playing" });
const cover = (page: Page): Locator =>
  shelfOf(page).getByRole("button", { name: "The Sea", exact: true });
/** The hedgehog in its boat, and what it wears there while it listens. */
const atHome = (page: Page): Locator => shelfOf(page).locator(".companion-hero-hedgehog");
const worn = (page: Page): Locator => atHome(page).locator('use[href$="#headphones"]');
const button = (place: Locator, name: string): Locator =>
  place.getByRole("button", { name, exact: true });

/** Opens the shelf with one recording, and waits until the hedgehog is there to start it. */
async function openShelfWithRecording(page: Page): Promise<void> {
  await openShelf(page, [CROWNED], { at: "now" });
  const isThere = page.waitForResponse(/\/recording-flights.*\.js$/);
  await pick(page, [recording("The Sea.mp3", { seconds: 120, title: "The Sea" })]);
  await isThere;
  // Fetched is not drawn yet: React waits up to 300 ms before it shows what it has waited for.
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 600)));
  await expect(cover(page)).toBeVisible();
}

/** Starts the recording, and waits until only the player is there. */
async function start(page: Page): Promise<void> {
  await cover(page).click();
  await expect(button(player(page), "Pause")).toBeVisible();
  await expect(scene(page)).toHaveCount(0);
}

test("it puts its headphones on, presses the button, and the recording plays", async ({ page }) => {
  await openShelfWithRecording(page);
  await cover(page).click();
  await expect(scene(page).locator('use[href$="#headphones"]')).toBeAttached();
  await expect(scene(page).locator('use[href$="#crown"]')).toBeAttached();
  await expect(scene(page)).toHaveAttribute("aria-hidden", "true");
  await expect(atHome(page)).toBeHidden();
  await expect(scene(page)).toHaveAttribute("data-sounds");
  await expect(button(player(page), "Pause")).toBeAttached();
  await expect(scene(page)).toHaveCount(0);
  await expect(button(player(page), "Pause")).toBeVisible();
});

test("a tap on it starts the sound at once, and presses nothing below", async ({ page }) => {
  await openShelfWithRecording(page);
  await cover(page).click();
  const pause = button(player(page), "Pause");
  const play = button(player(page), "Play");
  await expect(play).toBeAttached();
  await play.click({ force: true });
  await expect(scene(page)).toHaveCount(0);
  await expect(pause).toBeVisible();
});

test("Escape before the sound leads back to the shelf, and nothing is heard", async ({ page }) => {
  await openShelfWithRecording(page);
  await cover(page).click();
  await expect(player(page)).toBeAttached();
  await page.keyboard.press("Escape");
  await expect(player(page)).toHaveCount(0);
  await expect(scene(page)).toHaveCount(0);
  await expect(atHome(page)).toBeVisible();
  await expect(bar(page)).toHaveCount(0);
});

test("what plays on is heard in the boat, until it is paused", async ({ page }) => {
  await openShelfWithRecording(page);
  await start(page);
  await button(player(page), "Close").click();
  await expect(scene(page)).toHaveAttribute("data-sounds");
  await expect(cover(page)).toBeFocused();
  await expect(scene(page)).toHaveCount(0);
  await expect(atHome(page)).toBeVisible();
  await expect(worn(page)).toBeVisible();
  await button(bar(page), "Pause").click();
  await expect(worn(page)).toHaveCount(0);
});

test("after a pause it presses the button, and comes home without its headphones", async ({
  page,
}) => {
  await openShelfWithRecording(page);
  await start(page);
  await button(player(page), "Pause").click();
  await button(player(page), "Close").click();
  await expect(scene(page)).toBeAttached();
  await expect(scene(page)).not.toHaveAttribute("data-sounds");
  await expect(scene(page)).toHaveCount(0);
  await expect(atHome(page)).toBeVisible();
  await expect(worn(page)).toHaveCount(0);
});

test("the way back from the bar shows nothing, and leaves a pause a pause", async ({ page }) => {
  await openShelfWithRecording(page);
  await start(page);
  await button(player(page), "Pause").click();
  await button(player(page), "Close").click();
  await expect(scene(page)).toHaveCount(0);
  await bar(page)
    .getByRole("button", { name: /^Open the player/ })
    .click();
  await expect(button(player(page), "Play")).toBeVisible();
  await expect(scene(page)).toHaveCount(0);
});

test("one that waits in the bar goes on when it is taken off the shelf", async ({ page }) => {
  await openShelfWithRecording(page);
  await start(page);
  await button(player(page), "Pause").click();
  await button(player(page), "Close").click();
  await expect(scene(page)).toHaveCount(0);
  await start(page);
});

test("one whose file is gone is told of at once, and nothing lies over that", async ({ page }) => {
  await openShelfWithRecording(page);
  await page.reload(); // the storage of this page keeps no files
  const hasFetched = page.waitForResponse(/\/recording-flights.*\.js$/);
  await expect(cover(page)).toBeVisible();
  await hasFetched;
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 600)));
  await cover(page).click();
  await expect(scene(page)).toBeAttached();
  await expect(player(page)).toContainText("This file can no longer be read.");
  await expect(scene(page)).toHaveCount(0, { timeout: 1000 }); // and not only when it has waited long enough
});

test("with less motion it plays at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openShelfWithRecording(page);
  await page.evaluate(() => {
    new MutationObserver(() => {
      if (document.querySelector(".flight") !== null) document.title = "moved";
    }).observe(document.body, { childList: true, subtree: true });
  });
  await cover(page).click();
  await expect(button(player(page), "Pause")).toBeVisible();
  await button(player(page), "Close").click();
  await expect(cover(page)).toBeFocused();
  await expect(page).not.toHaveTitle("moved");
  await expect(worn(page)).toBeVisible();
});
