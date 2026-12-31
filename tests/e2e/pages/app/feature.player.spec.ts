// A listener with a recording, from the file window to the sleep timer, in the whole app over a storage in memory. The name of
// this file is the id of the module, so it goes with the module.
import { makeMp3, packZip } from "@app/samples";
import type { Locator, Page } from "@playwright/test";
import { noteOn, pick, recording } from "../../support/given-files.ts";
import { shelfOf } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";

const playerOf = (page: Page): Locator => page.locator('[data-screen="full.player"]');
const lineOf = (page: Page): Locator => playerOf(page).getByRole("slider");

/** Three files of one book, in a wrong order, each a chapter. */
const CHAPTERS = [
  recording("c.mp3", { seconds: 60, album: "The Sea", author: "Ada", title: "Home", track: 3 }),
  recording("a.mp3", { seconds: 60, album: "The Sea", author: "Ada", title: "Out", track: 1 }),
  recording("b.mp3", { seconds: 5, album: "The Sea", author: "Ada", title: "Storm", track: 2 }),
];

/** Holds back what the app gives to the device: no test can press a button on a lock screen. */
async function holdOutside(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const handlers = new Map<string, MediaSessionActionHandler | null>();
    navigator.mediaSession.setActionHandler = (action, handler) => {
      handlers.set(action, handler);
    };
    Object.assign(window, {
      pressOutside: (action: string) =>
        handlers.get(action)?.({ action: action as MediaSessionAction }),
    });
  });
}

/** Presses a button on the lock screen or on headphones. */
const pressOutside = (page: Page, action: MediaSessionAction): Promise<void> =>
  page.evaluate((name) => {
    (window as unknown as { pressOutside: (action: string) => void }).pressOutside(name);
  }, action);

/** Adds the book and opens it. It waits for the button. */
async function openRecording(page: Page): Promise<Locator> {
  await page.goto("/app/#main.shelf");
  await pick(page, CHAPTERS);
  await expect(noteOn(shelfOf(page))).toBeVisible();
  await shelfOf(page).getByRole("button", { name: "The Sea, Ada" }).click();
  const player = playerOf(page);
  await expect(player.getByRole("heading", { level: 1 })).toHaveText("The Sea");
  await expect(player.getByRole("button", { name: "Play" })).toBeVisible();
  await expect(page.locator(".flight")).toHaveCount(0);
  return player;
}

/** The place on the line, in seconds of the chapter. */
const placeOf = async (page: Page): Promise<number> => Number(await lineOf(page).inputValue());

test("three files are one book with three chapters, which plays, and goes on where the listener was", async ({
  page,
}) => {
  const player = await openRecording(page);
  await expect(player).toContainText("Chapter 1 of 3");
  await player.getByRole("button", { name: "Play" }).click();
  await expect.poll(() => placeOf(page)).toBeGreaterThan(0);

  // The sound goes from one file into the next by itself.
  await player.getByRole("button", { name: "Next chapter" }).click();
  await expect(player).toContainText("Storm");
  await expect(player).toContainText("Home", { timeout: 15_000 });
  await player.getByRole("button", { name: "Forward 30 seconds" }).click();
  await player.getByRole("button", { name: "Pause" }).click();
  const place = await placeOf(page);
  expect(place).toBeGreaterThanOrEqual(30);

  await player.getByRole("button", { name: "Close" }).click();
  const shelf = shelfOf(page);
  await expect(shelf).toContainText("Now listening");
  await expect(shelf).toContainText(/7\d%/);
  await expect(shelf).toContainText("1 min left");
  await shelf.getByRole("button", { name: "Continue" }).click();
  await expect(player).toContainText("Chapter 3 of 3");
  expect(Math.abs((await placeOf(page)) - place)).toBeLessThan(2);
});

test("the line moves with the keys, and the list of chapters leads to each of them", async ({
  page,
}) => {
  const player = await openRecording(page);
  await lineOf(page).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(lineOf(page)).toHaveAttribute("aria-valuetext", /^10 seconds of 1 minute$/);
  await player.getByRole("button", { name: /Chapter 1 of 3/ }).click();
  const list = page.locator('[data-screen="sheet.chapters"]');
  await expect(list.getByRole("button", { name: /^Out/ })).toHaveAttribute("aria-current");
  await list.getByRole("button", { name: /^Home/ }).click();
  await expect(player).toContainText("Chapter 3 of 3");
});

test("the speed is kept for the book, and the sound plays at it", async ({ page }) => {
  const player = await openRecording(page);
  await player.getByRole("button", { name: /^Speed/ }).click();
  const sheet = page.locator('[data-screen="sheet.speed"]');
  await sheet.getByRole("button", { name: "1.5×" }).click();
  await sheet.getByRole("button", { name: "Faster" }).click();
  await expect(sheet.getByRole("status")).toHaveText("1.55×");
  await page.keyboard.press("Escape");
  await player.getByRole("button", { name: "Close" }).click();
  await shelfOf(page).getByRole("button", { name: "The Sea, Ada" }).click();
  await expect(player.getByRole("button", { name: /^Speed/ })).toHaveText("Speed 1.55×");
});

test("the sleep timer stops the sound at the end of the chapter", async ({ page }) => {
  const player = await openRecording(page);
  await player.getByRole("button", { name: "Next chapter" }).click();
  await player.getByRole("button", { name: /^Sleep timer/ }).click();
  await page.getByRole("button", { name: "At the end of the chapter" }).click();
  await player.getByRole("button", { name: "Play" }).click();
  await expect(player.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(player.getByRole("button", { name: "Play" })).toBeVisible({ timeout: 15_000 });
  await expect(player).toContainText("Chapter 3 of 3");
  await expect(player.getByRole("button", { name: /^Sleep timer/ })).toHaveText("Sleep timer");
});

test("the lock screen shows the book, and its buttons work", async ({ page }) => {
  await holdOutside(page);
  const player = await openRecording(page);
  await player.getByRole("button", { name: "Play" }).click();
  await expect.poll(() => page.evaluate(() => navigator.mediaSession.metadata?.title)).toBe("Out");
  expect(await page.evaluate(() => navigator.mediaSession.metadata?.artist)).toBe("Ada");
  await pressOutside(page, "pause");
  await expect(player.getByRole("button", { name: "Play" })).toBeVisible();
});

test("a Play of the headphones while it plays does not go back", async ({ page }) => {
  await holdOutside(page);
  const player = await openRecording(page);
  await player.getByRole("button", { name: "Play" }).click();
  await lineOf(page).fill("40");
  await page.evaluate(() => {
    const now = Date.now.bind(Date);
    Date.now = () => now() + 2 * 60 * 60 * 1000;
  });
  await pressOutside(page, "play");
  await expect.poll(() => placeOf(page)).toBeGreaterThan(40);
});

test("from the start of a recording that is open waits at its start", async ({ page }) => {
  const player = await openRecording(page);
  await player.getByRole("button", { name: "Play" }).click();
  await lineOf(page).fill("40");
  await player.getByRole("button", { name: "Close" }).click();
  const shelf = shelfOf(page);
  await shelf.getByRole("button", { name: "More" }).press("Enter");
  await page.getByRole("button", { name: "From the start" }).press("Enter");
  await expect(player.getByRole("button", { name: "Play" })).toBeVisible();
  expect(await placeOf(page)).toBeLessThan(5);
});

test("an audiobook out of a ZIP is removed like any other book, also while it plays", async ({
  page,
}) => {
  await page.goto("/app/#main.shelf");
  const sounds = ["2.mp3", "1.mp3"].map(
    (name) => [name, makeMp3({ seconds: 30, album: "The Sea" })] as const,
  );
  await pick(page, [
    { name: "sea.zip", mimeType: "", buffer: Buffer.from(packZip(new Map(sounds))) },
  ]);
  const shelf = shelfOf(page);
  const cover = shelf.getByRole("button", { name: "The Sea", exact: true });
  await cover.click();
  await expect(playerOf(page)).toContainText("Chapter 1 of 2");
  await playerOf(page).getByRole("button", { name: "Play" }).click();
  await expect(playerOf(page).getByRole("button", { name: "Pause" })).toBeVisible();
  await playerOf(page).getByRole("button", { name: "Close" }).click();
  await shelf.getByRole("button", { name: "More" }).press("Enter");
  await page.getByRole("button", { name: "Remove from the library" }).press("Enter");
  await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).press("Enter");
  await expect(shelf.locator("[data-book]")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Now playing" })).toHaveCount(0);
});

test("a bookmark keeps the second, and the list leads back to it", async ({ page }) => {
  const player = await openRecording(page);
  await player.getByRole("button", { name: "Forward 30 seconds" }).click();
  await player.getByRole("button", { name: "Add a bookmark" }).click();
  await expect(player.getByRole("button", { name: "Remove the bookmark" })).toBeVisible();

  await player.getByRole("button", { name: "Next chapter" }).click();
  await expect(player.getByRole("button", { name: "Add a bookmark" })).toBeVisible();
  await player.getByRole("button", { name: "Bookmarks" }).click();
  const list = page.locator('[data-screen="sheet.notes"]');
  await list.getByRole("button", { name: /Out · 0:30/ }).click();
  await expect(list).toBeHidden();
  await expect(player).toContainText("Chapter 1 of 3");
  expect(await placeOf(page)).toBe(30);

  // From the page of all notes it opens the recording first.
  await player.getByRole("button", { name: "Close" }).click();
  await page.goto("/app/#main.notes");
  await page
    .locator('[data-screen="main.notes"]')
    .getByRole("button", { name: /Out · 0:30/ })
    .click();
  await expect(player.getByRole("button", { name: "Play" })).toBeVisible();
  await expect.poll(() => placeOf(page)).toBe(30);
});

test("the sound that somebody has chosen holds for this recording, and it goes on playing", async ({
  page,
}) => {
  const player = await openRecording(page);
  const sound = page.locator('[data-screen="sheet.sound"]');
  await player.getByRole("button", { name: "Sound" }).click();
  await sound.getByRole("button", { name: "Skip them" }).click();
  await sound.getByRole("button", { name: "Louder", exact: true }).click();
  await sound.getByRole("button", { name: "Close" }).click();
  await player.getByRole("button", { name: "Play" }).click();
  await expect.poll(() => placeOf(page)).toBeGreaterThan(1);
  await player.getByRole("button", { name: "Pause" }).click();

  await player.getByRole("button", { name: "Close" }).click();
  await page.goto("/app/#main.shelf");
  await shelfOf(page).getByRole("button", { name: "The Sea, Ada" }).click();
  await player.getByRole("button", { name: "Sound" }).click();
  await expect(sound.getByRole("button", { name: "Skip them" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(sound.getByRole("button", { name: "Louder", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
