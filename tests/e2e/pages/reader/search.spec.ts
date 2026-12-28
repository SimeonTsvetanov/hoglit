// The search in the open book: it finds every place of a word (AC-35), leads there and back, and marks the words on the page.
import type { Locator, Page } from "@playwright/test";
import { followAttribute } from "../../support/changes.ts";
import { goOffline } from "../../support/go-offline.ts";
import {
  readerOf,
  readShownWords,
  tapAt,
  turnPage,
  waitOutDoubleTap,
} from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import { openBook, openShelfWithBook } from "./open-book.ts";

/** How often "Queen" stands in the prepared book, also as "QUEEN". Counted in its file by another program. */
const KNOWN_COUNT = 77;

const sheetOf = (page: Page): Locator => page.locator('[data-screen="sheet.search"]');
const fieldOf = (page: Page): Locator => sheetOf(page).getByRole("textbox");
const marked = (page: Page): Promise<string> =>
  page.evaluate(() => window.readerPage.markedWords());

/** Opens the search from the sheet behind the three dots. */
async function openSearch(page: Page): Promise<void> {
  await tapAt(page, 0.5);
  await readerOf(page).getByRole("button", { name: "More", exact: true }).click();
  const more = page.locator('[data-screen="sheet.more"]');
  await more.getByRole("button", { name: "Search in the book" }).click();
}

test.beforeEach(async ({ page }) => {
  await openShelfWithBook(page);
  await openBook(page);
});

/** Writes into the field and waits for the answer below it. */
async function searchFor(page: Page, words: string, answer: RegExp | string): Promise<void> {
  await fieldOf(page).fill(words);
  await expect(sheetOf(page).getByRole("status")).toHaveText(answer);
}

test("finds every place of a word, however it is written, and without a connection", async ({
  page,
}) => {
  await openSearch(page);
  await expect(fieldOf(page)).toBeFocused();
  // It comes as a part of its own. In the app the service worker has it by then; these pages have none.
  await expect(sheetOf(page).locator(".seeker svg")).not.toHaveCount(0);
  // Its drawings come after it, and say so in no other way.
  await page.waitForLoadState("networkidle");
  await goOffline(page);
  await searchFor(page, "Queen", `${String(KNOWN_COUNT)} places`);
  await searchFor(page, "  QUEEN ", `${String(KNOWN_COUNT)} places`);
  await expect(sheetOf(page).getByRole("listitem")).toHaveCount(KNOWN_COUNT);
  await searchFor(page, "queens of zanzibar", /“queens of zanzibar” does not stand in this book/);
  await expect(sheetOf(page).getByRole("listitem")).toHaveCount(0);
});

test("leads to a place, marks the words there, and back to the page before", async ({ page }) => {
  await turnPage(page);
  const before = await readShownWords(page);
  await openSearch(page);
  await searchFor(page, "Off with his head", /^\d+ places?$/);
  const chapters = sheetOf(page).getByRole("heading", { level: 2 });
  await expect(chapters).toHaveText([/Mad Tea-Party/, /Croquet-Ground/, /Mock Turtle’s Story/]);
  const line = sheetOf(page).getByRole("listitem").first().getByRole("button");
  await expect(line.locator("mark")).toHaveText(/off with his head/i);
  await line.click();

  await expect(sheetOf(page)).toBeHidden();
  await expect.poll(() => marked(page)).toMatch(/off with his head/i);
  expect(await readShownWords(page)).toMatch(/off with his head/i);

  await page.goBack();
  await expect.poll(() => readShownWords(page)).toBe(before);

  await openSearch(page);
  await expect(fieldOf(page)).toHaveValue("Off with his head");
  await expect(line).toBeVisible();
  await sheetOf(page).getByRole("button", { name: "Clear" }).click();
  await expect.poll(() => marked(page)).toBe("");
});

test("the page begins with the sentence, and the words stay marked in other windows", async ({
  page,
}) => {
  await openSearch(page);
  await searchFor(page, "marmalade", /^\d+ places?$/);
  await sheetOf(page).getByRole("listitem").first().getByRole("button").click();
  await expect.poll(() => marked(page)).toMatch(/^marmalade$/i);
  // Each window takes out the break before the sentence, which cuts a text in two, and sets it anew.
  for (const width of [700, 420, 1100]) {
    await page.setViewportSize({ width, height: 700 });
    await expect.poll(() => readShownWords(page)).toMatch(/^She took down a jar .*marmalade/i);
    await expect.poll(() => marked(page)).toMatch(/^marmalade$/i);
  }
});

test("a place is no highlight: a tap on it turns the page", async ({ page }) => {
  await openSearch(page);
  await searchFor(page, "White Rabbit", /^\d+ places$/);
  await sheetOf(page).getByRole("listitem").first().getByRole("button").click();
  await expect.poll(() => marked(page)).toMatch(/white rabbit/i);
  await waitOutDoubleTap(page);
  const at = await page.evaluate(() => window.readerPage.markedPoint());
  if (at === undefined) throw new Error("Nothing is marked.");
  await page.mouse.click(at.x, at.y);
  await expect(readerOf(page).getByRole("group", { name: "Highlight" })).toHaveCount(0);
});

test("the hedgehog looks with its glass for every word, and shows how it ended", async ({
  page,
}) => {
  await openSearch(page);
  const hedgehog = sheetOf(page).locator(".seeking");
  await expect(hedgehog).toHaveAttribute("data-doing", "waiting");
  const seen = await followAttribute(page, "data-doing");
  await searchFor(page, "Queen", /places$/);
  await expect(hedgehog).toHaveAttribute("data-doing", "found");
  await searchFor(page, "zanzibar", /does not stand in this book/);
  await expect(hedgehog).toHaveAttribute("data-doing", "nothing");
  expect(await seen()).toEqual(["looking", "found", "looking", "nothing"]);
});
