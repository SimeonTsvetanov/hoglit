// The sound goes on while the reader looks around, and the bar shows it. The name of this file is the id of the module, so it
// goes with the module.
import type { Locator, Page } from "@playwright/test";
import { pick, recording, sample } from "../../support/given-files.ts";
import { openFromMenu } from "../../support/open-from-menu.ts";
import { shelfOf, waitOutDoubleTap } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";

const playerOf = (page: Page): Locator => page.locator('[data-screen="full.player"]');
const barOf = (page: Page): Locator => page.getByRole("region", { name: "Now playing" });

/** A whole PNG, 2 by 3 points. With a cover the tests also hear of a picture that is asked for when it is gone. */
const PICTURE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAEElEQVR42mNQcGgAIgYUCgA09QVB3rZnNgAAAABJRU5ErkJggg==",
  "base64",
);

const CHAPTERS = [
  recording("a.mp3", {
    seconds: 130,
    album: "The Sea",
    author: "Ada",
    title: "Out",
    track: 1,
    picture: PICTURE,
  }),
  recording("b.mp3", { seconds: 60, album: "The Sea", author: "Ada", title: "Home", track: 2 }),
];

/** Adds a recording and a text, and opens the player. */
async function openPlayer(page: Page): Promise<Locator> {
  await page.goto("/app/#main.shelf");
  await pick(page, [...CHAPTERS, sample("alice")]);
  await expect(shelfOf(page).locator("[data-book]")).toHaveCount(2);
  await shelfOf(page).getByRole("button", { name: "The Sea, Ada" }).click();
  await expect(playerOf(page).getByRole("button", { name: "Play" })).toBeVisible();
  return playerOf(page);
}

/** Plays, and closes the player. */
async function listenOnShelf(page: Page): Promise<Locator> {
  const player = await openPlayer(page);
  await player.getByRole("button", { name: "Play" }).click();
  await expect(player.getByRole("button", { name: "Pause" })).toBeVisible();
  await player.getByRole("button", { name: "Close" }).click();
  await expect(barOf(page)).toBeVisible();
  await waitOutDoubleTap(page);
  return barOf(page);
}

test("closing the player keeps the sound, and the bar pauses it and leads back", async ({
  page,
}) => {
  const bar = await listenOnShelf(page);
  await expect(bar).toContainText("The Sea");
  await expect(bar).toContainText(/Out.*3 min left/);
  await bar.getByRole("button", { name: "Pause" }).click();
  await expect(bar.getByRole("button", { name: "Play", exact: true })).toBeFocused();
  await bar.getByRole("button", { name: "Play", exact: true }).click();
  await bar.getByRole("button", { name: "Open the player: The Sea, Out" }).click();
  await expect(playerOf(page).getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(bar).toHaveCount(0);
});

test("the bar stands below the menu, the settings, help and the hedgehog, and covers nothing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const bar = await listenOnShelf(page);
  await expect(bar).not.toContainText(/min left/, { useInnerText: true });
  const boxOf = async (one: Locator) => {
    const box = await one.boundingBox();
    if (box === null) throw new Error("It is not on the screen.");
    return box;
  };
  const { y: top } = await boxOf(page.locator(".layers-bar"));
  const tile = shelfOf(page).getByRole("button", { name: "Add book" });
  await tile.scrollIntoViewIfNeeded();
  const add = await boxOf(tile);
  expect(add.y + add.height).toBeLessThanOrEqual(top);
  await shelfOf(page).getByRole("button", { name: "Menu" }).click();
  const menu = page.locator('[data-screen="sheet.menu"]');
  await expect(menu.getByRole("heading", { level: 1 })).toBeVisible();
  await menu.evaluate((element) =>
    Promise.allSettled(element.getAnimations({ subtree: true }).map(({ finished }) => finished)),
  );
  const last = menu.getByRole("button").last();
  await last.scrollIntoViewIfNeeded();
  const row = await boxOf(last);
  expect(row.y + row.height).toBeLessThanOrEqual(top);
  await page.keyboard.press("Escape");
  const hedgehog = shelfOf(page).getByRole("button", { name: /^Your hedgehog/ });
  for (const [screen, open] of [
    ["main.settings", () => openFromMenu(page, "Settings")],
    ["main.help", () => openFromMenu(page, "Help")],
    ["companion.home", () => hedgehog.press("Enter")],
  ] as const) {
    await open();
    const close = page.locator(`[data-screen="${screen}"]`).getByRole("button", { name: "Close" });
    const { y, height } = await boxOf(close);
    expect(y + height).toBeLessThanOrEqual(top);
    await expect(bar).toBeVisible();
    await waitOutDoubleTap(page);
    await close.click();
  }
});

test("a text that is opened pauses the sound, and the bar waits for the reader on the shelf", async ({
  page,
}) => {
  const bar = await listenOnShelf(page);
  await shelfOf(page)
    .getByRole("button", { name: /^Alice/ })
    .click();
  await expect(page.locator('[data-screen="full.reader"]')).toBeVisible();
  await expect(bar).toHaveCount(0);
  await page.goBack();
  await expect(bar.getByRole("button", { name: "Play", exact: true })).toBeVisible();
});

test("the bar is put away with one press, and what was never heard gets none", async ({ page }) => {
  const bar = await listenOnShelf(page);
  await bar.getByRole("button", { name: "Stop and close the bar" }).click();
  await expect(bar).toHaveCount(0);
  await expect(shelfOf(page).locator(":focus")).toHaveCount(1);
  await shelfOf(page).getByRole("button", { name: "The Sea, Ada" }).click();
  await expect(playerOf(page).getByRole("button", { name: "Play" })).toBeVisible();
  await waitOutDoubleTap(page);
  await playerOf(page).getByRole("button", { name: "Close" }).click();
  await expect(shelfOf(page).getByRole("button", { name: "Menu" })).toBeVisible();
  await expect(bar).toHaveCount(0);
});

test("without the module, closing the player ends the sound", async ({ page }) => {
  await page.goto("/app/?off=feature.nowbar#main.shelf");
  await pick(page, CHAPTERS);
  const cover = shelfOf(page).getByRole("button", { name: "The Sea, Ada" });
  await cover.click();
  await playerOf(page).getByRole("button", { name: "Play" }).click();
  await waitOutDoubleTap(page);
  await playerOf(page).getByRole("button", { name: "Close" }).click();
  await cover.click();
  await expect(playerOf(page).getByRole("button", { name: "Play" })).toBeVisible();
});
