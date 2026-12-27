// What a reader marks and writes in a book: it is there after the app was closed, it stays on its words when the letters grow
// (AC-31), and it leaves the app as a file when the reader wants it (AC-34).
import type { Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { createFinger, holdAt } from "../../support/hold-finger.ts";
import {
  readerOf,
  readShownWords,
  tapAt,
  turnPage,
  waitOutDoubleTap,
} from "../../support/open-book.ts";
import { selectWord } from "../../support/select-word.ts";
import { expect, test } from "../../support/test.ts";
import { openBook, openShelfWithBook, TITLE, waitForPage } from "./open-book.ts";

/** The words on a colour. */
const marked = (page: Page): Promise<string> =>
  page.evaluate(() => window.readerPage.markedWords());
const barOf = (page: Page, name: "Selected words" | "Highlight") =>
  readerOf(page).getByRole("group", { name });

/** Opens the bars above and below the page. */
const openBars = (page: Page): Promise<void> => tapAt(page, 0.5);

/** Taps the first word that is marked. */
async function tapMark(page: Page): Promise<void> {
  await expect.poll(() => marked(page)).not.toBe("");
  const at = await page.evaluate(() => window.readerPage.markedPoint());
  if (at === undefined) throw new Error("Nothing is marked.");
  await waitOutDoubleTap(page);
  await page.mouse.click(at.x, at.y);
  await expect(barOf(page, "Highlight")).toBeVisible();
}

/** Opens a row of the sheet behind the three dots. */
async function openFromMore(page: Page, name: string): Promise<void> {
  await openBars(page);
  await readerOf(page).getByRole("button", { name: "More", exact: true }).click();
  await page.locator('[data-screen="sheet.more"]').getByRole("button", { name }).click();
  await waitOutDoubleTap(page); // because what opens can have a button in the very place of this one
}

test.beforeEach(async ({ page }) => {
  await openShelfWithBook(page);
  await openBook(page);
  await turnPage(page);
});

test("a highlight is there after a new start, and on the same word when the letters grow", async ({
  page,
}) => {
  const word = await selectWord(page);
  const bar = barOf(page, "Selected words");
  await bar.getByRole("button", { name: "Green" }).click();
  await expect(bar).toBeHidden();
  await expect.poll(() => marked(page)).toBe(word);
  const before = await readShownWords(page);
  expect(before).toContain(word);

  await page.reload();
  await waitForPage(page);
  await expect.poll(() => marked(page)).toBe(word);

  await openBars(page);
  await readerOf(page).getByRole("button", { name: "Text", exact: true }).click();
  const text = page.locator('[data-screen="sheet.text"]');
  await text.getByRole("button", { name: "Larger letters" }).first().click();
  await text.getByRole("button", { name: "Close", exact: true }).click();
  await expect.poll(() => marked(page)).toBe(word);
});

test("a tap on a highlight opens it: a note to it is kept, and it can go and come back", async ({
  page,
}) => {
  const word = await selectWord(page);
  await barOf(page, "Selected words").getByRole("button", { name: "Yellow" }).click();
  await tapMark(page);
  const bar = barOf(page, "Highlight");
  await bar.getByRole("button", { name: "Note" }).click();
  const sheet = page.locator('[data-screen="sheet.note"]');
  await sheet.getByLabel("Your note").fill("Look this up.");
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(sheet).toHaveCount(0);

  await tapMark(page);
  await expect(bar).toContainText("Look this up.");
  await bar.getByRole("button", { name: "Remove" }).click();
  await expect.poll(() => marked(page)).toBe("");
  await readerOf(page).getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => marked(page)).toBe(word);
  await expect(bar).toContainText("Look this up.");
});

test("“Removed” leaves the page by itself after a few seconds, and at once with a tap on the page", async ({
  page,
}) => {
  const undo = readerOf(page).getByRole("button", { name: "Undo" });
  const remove = async (): Promise<void> => {
    await selectWord(page);
    await barOf(page, "Selected words").getByRole("button", { name: "Yellow" }).click();
    await tapMark(page);
    await barOf(page, "Highlight").getByRole("button", { name: "Remove" }).click();
    await expect(undo).toBeVisible();
  };

  await remove();
  await waitOutDoubleTap(page);
  await tapAt(page, 0.5);
  await expect(undo).toHaveCount(0);
  await expect(readerOf(page).getByRole("button", { name: "More", exact: true })).toBeHidden(); // no bars for that tap

  await remove();
  await page.mouse.move(2, 2); // a pointer that rests on it would hold it
  await expect(undo).toHaveCount(0, { timeout: 9000 });
  await expect.poll(() => marked(page)).toBe("");
});

test("“Translate” opens the selected words in Google Translate, and nothing before it is pressed", async ({
  page,
}) => {
  // The page of Google is not opened here: what the app asks the browser for is the whole of its part.
  await page.evaluate(() => {
    const asked: string[] = [];
    Object.assign(window, { asked, open: (address: string) => void asked.push(address) });
  });
  const asked = (): Promise<readonly string[]> =>
    page.evaluate(() => (window as unknown as { asked: readonly string[] }).asked); // because the lines above put it there
  const word = await selectWord(page);
  const bar = barOf(page, "Selected words");
  await expect(bar.getByRole("button", { name: "Translate" })).toBeVisible();
  expect(await asked()).toEqual([]);
  await bar.getByRole("button", { name: "Translate" }).click();
  const [address = ""] = await asked();
  expect(address.startsWith("https://translate.google.com/?")).toBe(true);
  expect(Object.fromEntries(new URL(address).searchParams)).toEqual({
    sl: "auto",
    tl: "en",
    text: word,
    op: "translate",
  });

  await bar.getByRole("button", { name: "Yellow" }).click();
  await tapMark(page);
  await barOf(page, "Highlight").getByRole("button", { name: "Translate" }).click();
  expect(await asked()).toHaveLength(2);
});

test("words that are highlighted take the new colour in place of the old, and can lose it", async ({
  page,
}) => {
  const word = await selectWord(page);
  const bar = barOf(page, "Selected words");
  await bar.getByRole("button", { name: "Yellow" }).click();
  await expect.poll(() => marked(page)).toBe(word);

  // Selected again, the bar says which colour lies there, and the new one is the only one.
  await waitOutDoubleTap(page);
  expect(await selectWord(page)).toBe(word);
  await expect(bar.getByRole("button", { name: "Yellow" })).toHaveAttribute("aria-pressed", "true");
  await bar.getByRole("button", { name: "Blue" }).click();
  await expect(bar).toBeHidden();
  await expect.poll(() => marked(page)).toBe(word);
  await tapMark(page);
  const highlight = barOf(page, "Highlight");
  await expect(highlight.getByRole("button", { name: "Blue" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await waitOutDoubleTap(page);
  await selectWord(page);
  await bar.getByRole("button", { name: "Remove" }).click();
  await expect.poll(() => marked(page)).toBe("");
  await expect(bar).toBeHidden();
});

test("the ribbon marks the page, and the list of the book leads back to it", async ({ page }) => {
  const reader = readerOf(page);
  const there = await readShownWords(page);
  await openBars(page);
  await reader.getByRole("button", { name: "Add a bookmark" }).click();
  await expect(reader.getByRole("button", { name: "Remove the bookmark" })).toBeVisible();
  await waitOutDoubleTap(page);
  await openBars(page); // closes them
  await expect(reader.getByRole("img", { name: "Bookmark" })).toBeVisible();
  await waitOutDoubleTap(page);
  await turnPage(page);
  await expect(reader.getByRole("img", { name: "Bookmark" })).toHaveCount(0);

  await openFromMore(page, "Notes and bookmarks");
  const list = page.locator('[data-screen="sheet.notes"]');
  await list
    .getByRole("button", { name: /Bookmark/ })
    .first()
    .click();
  await expect(list).toHaveCount(0);
  await expect.poll(() => readShownWords(page)).toBe(there);
  await expect(reader.getByRole("img", { name: "Bookmark" })).toBeVisible();
});

test("all notes stand in one list, and go into a file", async ({ page }) => {
  const word = await selectWord(page);
  await barOf(page, "Selected words").getByRole("button", { name: "Pink" }).click();
  await expect.poll(() => marked(page)).toBe(word);
  await page.goto("/reader/#main.notes");
  const notes = page.locator('[data-screen="main.notes"]');
  await expect(notes.getByRole("heading", { name: TITLE })).toBeVisible();
  await expect(notes).toContainText(word);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    notes.getByRole("button", { name: "Save to a file" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("Hoglit notes.md");
  const text = await readFile(await download.path(), "utf8");
  expect(text).toContain(TITLE);
  expect(text).toContain(word);
  await expect(notes.getByRole("status").filter({ hasText: "saved" })).toBeVisible();
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("a finger that holds a word marks it, and its handle takes more", async ({ page }) => {
    const box = await readerOf(page).locator("[data-book-pages]").boundingBox();
    if (box === null) throw new Error("No book is open.");
    for (let turns = 0; turns < 3; turns += 1) await turnPage(page); // to a page full of text
    const finger = await createFinger(page);
    await holdAt(page, finger, { x: box.x + box.width * 0.45, y: box.y + box.height * 0.4 });
    const bar = barOf(page, "Selected words");
    await expect(bar).toBeVisible();
    const handle = await page.evaluate(() => window.readerPage.handles()["to"]);
    if (handle === undefined) throw new Error("There is no handle.");
    await finger.down(handle);
    await finger.moveTo({ x: handle.x, y: handle.y + 60 });
    await expect(bar).toBeHidden(); // so that it never lies under the finger
    await finger.up();
    await expect(bar).toBeVisible();
    await bar.getByRole("button", { name: "Blue" }).click();
    await expect.poll(async () => (await marked(page)).split(/\s+/).length).toBeGreaterThan(5);
    // The colour is there a moment before the words are put down, because they stay selected when it cannot be kept.
    await expect.poll(() => page.evaluate(() => window.readerPage.handles())).toEqual({});
  });
});
