// The hedgehog celebrates the goal of the day, a new level, and a book that was read or heard to its end: once, and in nobody's way.
import type { Locator, Page } from "@playwright/test";
import { type FileToPick, pick, recording } from "../../support/given-files.ts";
import { expect, test } from "../../support/test.ts";
import { type Cell, openShelf, readFor, shelfOf } from "./kept-reading.ts";

/** Four days with a book. A fifth makes level 7. */
const FOUR_DAYS = [1, 2, 3, 4].map((daysAgo) => readFor(25, daysAgo));
const feast = (page: Page, kind = ""): Locator =>
  page.locator(kind === "" ? ".feast" : `.feast[data-feast="${kind}"]`);
const atHome = (page: Page): Locator => shelfOf(page).locator(".companion-hero-hedgehog");
const words = (page: Page): Locator => page.locator(".feast-words");

const wait = (page: Page, ms: number): Promise<void> =>
  page.evaluate((time) => new Promise((resolve) => setTimeout(resolve, time)), ms);

/** Opens the shelf, and waits until the hedgehog watches what the reader reaches: that part is fetched after the shelf. */
async function openWatchedShelf(
  page: Page,
  cells: readonly Cell[],
  at?: { readonly at: "now" },
): Promise<void> {
  const isThere = page.waitForResponse(/\/book-flights/);
  await openShelf(page, cells, at);
  await isThere;
  await wait(page, 600); // React waits up to 300 ms before it shows what it has waited for
}

/** Keeps more reading while the app is there, and comes back to it: then it looks again. */
async function readMore(page: Page, [key, record]: Cell): Promise<void> {
  await expect(atHome(page)).toBeAttached();
  await page.evaluate(
    ([name, text]) => {
      window.keepRecord(name, text);
      document.dispatchEvent(new Event("visibilitychange"));
    },
    [key, JSON.stringify(record)] as const,
  );
}

/** Writes every scene that comes from now on into the title of the page. */
const watchScenes = (page: Page): Promise<void> =>
  page.evaluate(() => {
    document.title = "still";
    new MutationObserver(() => {
      if (document.querySelector(".feast, .feast-words") !== null) document.title = "moved";
    }).observe(document.body, { childList: true, subtree: true });
  });

test("the goal of the day is celebrated once, and the shelf can be used meanwhile", async ({
  page,
}) => {
  await openWatchedShelf(page, [readFor(21, 0)]);
  await readMore(page, readFor(12, 0, { bookId: "emma" }));
  await expect(feast(page, "goal")).toHaveRole("status");
  await expect(words(page)).toHaveText("Hooray, today's goal is ours!");
  await expect(atHome(page)).toBeHidden();
  await shelfOf(page).getByRole("button", { name: "Menu" }).click();
  await expect(page.locator('[data-screen="sheet.menu"]')).toBeVisible();
  await expect(feast(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-screen="sheet.menu"]')).toHaveCount(0);
  await expect(atHome(page)).toBeVisible();
  await watchScenes(page);
  await readMore(page, readFor(5, 0, { bookId: "walden" }));
  await expect(shelfOf(page)).toContainText("38 min");
  await wait(page, 700);
  await expect(page).toHaveTitle("still");
});

test("a new level comes with a gift on a parachute, and a touch ends it", async ({ page }) => {
  await openWatchedShelf(page, FOUR_DAYS);
  await readMore(page, readFor(22, 0));
  await expect(feast(page, "level").locator(".feast-gift img")).toHaveCount(2);
  await expect(words(page)).toContainText("Level 7");
  await expect(atHome(page)).toBeHidden();
  await page.mouse.click(200, 500);
  await expect(feast(page)).toHaveCount(0);
  await expect(atHome(page)).toBeVisible();
});

test("both on one evening come one after the other, and end by themselves", async ({ page }) => {
  await openWatchedShelf(page, FOUR_DAYS);
  await readMore(page, readFor(35, 0));
  await expect(feast(page, "goal")).toBeAttached();
  await expect(feast(page)).toHaveCount(1);
  await expect(feast(page, "level")).toBeAttached();
  await expect(feast(page)).toHaveCount(1);
  await expect(feast(page)).toHaveCount(0, { timeout: 8000 });
  await expect(atHome(page)).toBeVisible();
});

test("under a sheet it waits until the shelf is on top again", async ({ page }) => {
  await openWatchedShelf(page, []);
  await expect(atHome(page)).toBeVisible();
  await shelfOf(page).getByRole("button", { name: "Menu" }).click();
  await expect(page.locator('[data-screen="sheet.menu"]')).toBeVisible();
  await watchScenes(page);
  await readMore(page, readFor(35, 0));
  await expect(page.locator('[data-screen="sheet.menu"]')).toContainText("35 min");
  await wait(page, 700);
  await expect(page).toHaveTitle("still");
  await page.keyboard.press("Escape");
  await expect(feast(page, "goal")).toBeAttached();
});

test("what was reached before the app was opened is not celebrated again", async ({ page }) => {
  await openWatchedShelf(page, [...FOUR_DAYS, readFor(35, 0)]);
  await expect(shelfOf(page)).toContainText("35 min");
  await watchScenes(page);
  await wait(page, 700);
  await expect(page).toHaveTitle("still");
});

test("with less motion there are only the words, and they leave by themselves", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openWatchedShelf(page, []);
  await readMore(page, readFor(35, 0));
  await expect(words(page)).toBeVisible();
  await expect(words(page)).toHaveText("Hooray, today's goal is ours!");
  await expect(feast(page).locator(".feast-figure")).toBeHidden();
  await expect(atHome(page)).toBeVisible();
  await expect(feast(page)).toHaveCount(0, { timeout: 8000 });
});

/** A story of one page, with just enough words to tell whether somebody has read it. */
const STORY: FileToPick = {
  name: "The Little Boat.txt",
  mimeType: "",
  buffer: Buffer.from("The boat went home over the long sea. ".repeat(8)),
};
const closing = (page: Page): Locator => page.locator(".opening");
const story = (page: Page): Locator =>
  shelfOf(page).getByRole("button", { name: "The Little Boat", exact: true });

async function openShelfWithStory(page: Page): Promise<void> {
  await openWatchedShelf(page, [], { at: "now" });
  await pick(page, [STORY]);
  await expect(story(page)).toBeVisible();
}

/** Opens the story, keeps its page open for so long, and closes it. */
async function readStory(page: Page, ms: number): Promise<void> {
  await story(page).click();
  await expect(page.locator('[data-screen="full.reader"] [aria-busy="true"]')).toHaveCount(0);
  await expect(closing(page)).toHaveCount(0);
  await wait(page, ms);
  await page.goBack();
}

test("a book that was read to its end is held up before it goes back, once", async ({ page }) => {
  await openShelfWithStory(page);
  await readStory(page, 3500); // so long 64 words take the fastest reader
  await expect(words(page)).toHaveText("To the very last page. Bravo!");
  await expect(words(page)).toBeVisible();
  await expect(closing(page)).toHaveCount(0);
  await expect(atHome(page)).toBeVisible();
  await expect(shelfOf(page)).toContainText("Finished");
  await readStory(page, 100);
  await expect(closing(page)).toBeAttached();
  await watchScenes(page);
  await expect(closing(page)).toHaveCount(0);
  await expect(words(page)).toHaveCount(0);
});

test("a recording that was heard to its end is held up too", async ({ page }) => {
  await openShelf(page, [], { at: "now" });
  const isThere = page.waitForResponse(/\/recording-flights.*\.js$/);
  await pick(page, [recording("The Sea.mp3", { seconds: 3, title: "The Sea" })]);
  await isThere;
  await wait(page, 600); // React waits up to 300 ms before it shows what it has waited for
  await shelfOf(page).getByRole("button", { name: "The Sea", exact: true }).click();
  const player = page.locator('[data-screen="full.player"]');
  await player.getByRole("button", { name: "Play", exact: true }).click();
  await expect(player.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
  await expect(player.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  await player.getByRole("button", { name: "Close", exact: true }).click();
  await expect(words(page)).toHaveText("To the very last word. Bravo!");
  await expect(words(page)).toBeVisible();
  await expect(page.locator(".listening")).toHaveCount(0);
  await expect(atHome(page)).toBeVisible();
});
