// The dictionary of a word on the page, and the list of the words that were looked up (AC-32, AC-33).
import { makeStarDict } from "@app/samples";
import type { Locator, Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { serveDictionary } from "../../support/given-files.ts";
import { goOffline } from "../../support/go-offline.ts";
import { readShownWords, turnPage, turnToText } from "../../support/open-book.ts";
import { selectionBarOf, selectWord } from "../../support/select-word.ts";
import { touchElsewhere } from "../../support/pass-time.ts";
import { expect, test } from "../../support/test.ts";
import { openBook, openShelfWithBook, TITLE } from "./open-book.ts";

const sheetOf = (page: Page): Locator => page.locator('[data-screen="sheet.word"]');

/** Selects a word and opens its sheet. */
async function lookUp(page: Page): Promise<string> {
  const word = await selectWord(page);
  await selectionBarOf(page).getByRole("button", { name: "Dictionary" }).click();
  await expect(sheetOf(page).getByRole("heading", { level: 1 })).toHaveText(word);
  return word;
}

/** Opens the list My words, without loading the page again. */
async function openWords(page: Page): Promise<Locator> {
  await page.goto("/reader/#main.notes");
  const notes = page.locator('[data-screen="main.notes"]');
  await notes.getByText("My words", { exact: true }).click();
  return notes;
}

test.beforeEach(async ({ page }) => {
  await serveDictionary(page);
  await openShelfWithBook(page);
  await openBook(page);
  await turnToText(page);
});

test("our dictionary comes when it is asked for, explains the word, and answers from then on without a connection", async ({
  page,
}) => {
  await lookUp(page);
  const sheet = sheetOf(page);
  await expect(sheet).toContainText("There is no dictionary here yet");
  await expect(sheet.locator(".seeking")).toHaveAttribute("data-doing", "waiting");
  await sheet.getByRole("button", { name: /English dictionary/ }).click();
  await expect(sheet).toContainText("Saved in My words");
  await expect(sheet.locator(".seeking")).toHaveAttribute("data-doing", "found");
  await expect(sheet.locator(".lookup-meaning").first()).not.toBeEmpty();
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(sheet).toHaveCount(0);

  await goOffline(page);
  await turnPage(page);
  await lookUp(page);
  await expect(sheet.locator(".lookup-source")).toHaveText("English (WordNet 3.1)");
});

test("a word that was looked up stands in the list with its sentence, leads to its page, and can go and come back", async ({
  page,
}) => {
  const word = await lookUp(page);
  await sheetOf(page)
    .getByRole("button", { name: /English dictionary/ })
    .click();
  await expect(sheetOf(page)).toContainText("Saved in My words");

  const notes = await openWords(page);
  const entry = notes.getByRole("listitem");
  await expect(entry).toHaveCount(1);
  await expect(entry).toContainText(TITLE);
  const sentence = await entry.locator(".lookup-sentence").innerText();
  expect(sentence).toContain(word);

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    notes.getByRole("button", { name: "Save to a file" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("Hoglit words.csv");
  expect(await readFile(await download.path(), "utf8")).toContain(TITLE);

  await entry.getByRole("button", { name: /^Remove/ }).click();
  await expect(notes).toContainText("Removed");
  await notes.getByRole("button", { name: "Undo" }).click();
  await entry.getByRole("button").first().click();
  await expect.poll(() => readShownWords(page)).toContain(sentence.replace("…", ""));
});

test("when “Removed” has passed, the list of words says that it is empty", async ({ page }) => {
  await lookUp(page);
  await sheetOf(page)
    .getByRole("button", { name: /English dictionary/ })
    .click();
  await expect(sheetOf(page)).toContainText("Saved in My words");
  const notes = await openWords(page);
  await notes
    .getByRole("listitem")
    .getByRole("button", { name: /^Remove/ })
    .click();
  await expect(notes.getByRole("button", { name: "Undo" })).toBeVisible();
  await touchElsewhere(page);
  await expect(notes.getByRole("button", { name: "Undo" })).toHaveCount(0);
  await expect(notes.getByRole("listitem")).toHaveCount(0);
  await expect(notes.locator(".lookup-none")).toBeVisible();
});

test("a dictionary out of a file of the reader is asked too, and goes in Settings", async ({
  page,
}) => {
  const word = await lookUp(page);
  const parts = makeStarDict([{ word, text: "made up for this test" }], {
    name: "Made up",
    types: "m",
  });
  const files = Array.from(parts, ([ending, bytes]) => ({
    name: `made-up${ending}`,
    mimeType: "",
    buffer: Buffer.from(bytes),
  }));
  const opened = page.waitForEvent("filechooser");
  await sheetOf(page)
    .getByRole("button", { name: /from a file/ })
    .click();
  await (await opened).setFiles(files);
  await expect(sheetOf(page)).toContainText("made up for this test");

  await page.goto("/reader/#main.settings");
  const settings = page.locator('[data-screen="main.settings"]');
  const remove = settings.getByRole("button", { name: "Remove Made up" });
  await remove.click();
  await settings.getByRole("button", { name: "Undo" }).click();
  await remove.click();
  await settings.getByRole("button", { name: "Close" }).click();
  await expect(settings).toHaveCount(0);
  await page.goto("/reader/#main.settings");
  await expect(settings.getByRole("heading", { name: "Dictionaries" })).toBeVisible();
  await expect(remove).toHaveCount(0);
});

test("a dictionary whose “Undo” has passed is gone for good, also when Settings are never closed", async ({
  page,
}) => {
  await lookUp(page);
  await sheetOf(page)
    .getByRole("button", { name: /English dictionary/ })
    .click();
  await expect(sheetOf(page)).toContainText("Saved in My words");
  await page.goto("/reader/#main.settings");
  const settings = page.locator('[data-screen="main.settings"]');
  const remove = settings.getByRole("button", { name: /^Remove English/ });
  await remove.click();
  await expect(settings.getByRole("button", { name: "Undo" })).toBeVisible();
  await touchElsewhere(page);
  await expect(settings.getByRole("button", { name: "Undo" })).toHaveCount(0);
  await expect(async () => {
    await page.reload();
    await expect(settings.getByRole("heading", { name: "Dictionaries" })).toBeVisible();
    await expect(remove).toHaveCount(0);
  }).toPass();
});
