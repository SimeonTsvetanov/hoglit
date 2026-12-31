// The book as one long roll, for whoever has chosen it in the sheet "Text": a finger scrolls it, and the place is kept as in pages.
import { makePdf } from "@app/samples";
import type { Page } from "@playwright/test";
import {
  closeSheets,
  readerOf,
  shelfOf,
  tapAt,
  waitUntilTapsCount,
} from "../../support/open-book.ts";
import { createRollFinger } from "../../support/roll-finger.ts";
import { expect, test } from "../../support/test.ts";
import { wordsInWindow } from "../../support/words-on-roll.ts";
import { BOOK_FILE } from "./book-file.ts";
import { openBook, openShelfWithBook, wordsOn } from "./open-book.ts";

test.use({ hasTouch: true, viewport: { width: 390, height: 780 } });

/** Opens the sheet over the page, and returns the line with the two ways to read. */
async function openText(page: Page) {
  await page.evaluate(() => {
    window.readerPage.openText();
  });
  return page.locator('[data-screen="sheet.text"]').getByRole("group", { name: "How you read" });
}

/** Chooses one of them, and closes the sheet. */
async function choose(page: Page, name: "Page by page" | "Scroll down"): Promise<void> {
  const ways = await openText(page);
  await ways.getByRole("button", { name }).click();
  await expect(ways.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
  await closeSheets(page);
}

const percentOf = async (page: Page): Promise<number> =>
  Number.parseInt(/(\d+)\s?%/.exec(await readerOf(page).innerText())?.[1] ?? "0", 10);

test("a book stands in pages until the reader chooses to scroll, and then keeps his place", async ({
  page,
}) => {
  await openShelfWithBook(page);
  await openBook(page);
  const ways = await openText(page);
  await expect(ways.getByRole("button", { name: "Page by page" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await closeSheets(page);
  const first = (await wordsOn(page)).split(/\s+/).slice(0, 3);

  await choose(page, "Scroll down");
  // Tried again as a whole: the old pages leave while one looks at them.
  await expect(async () => {
    expect((await wordsInWindow(page)).join(" ")).toContain(first.join(" "));
  }).toPass();
  const finger = await createRollFinger(page);
  for (let time = 0; time < 5; time += 1) await finger.push(1_500);
  await expect.poll(() => percentOf(page)).toBeGreaterThan(2);
  const seen = await wordsInWindow(page);

  // A tap at the edge turns nothing here: it brings the bars, as one in the middle.
  await tapAt(page, 0.95);
  await expect(readerOf(page).getByRole("button", { name: "More", exact: true })).toBeVisible();
  expect(await wordsInWindow(page)).toEqual(seen);
  await finger.push(300);
  await expect(readerOf(page).getByRole("button", { name: "More", exact: true })).toBeHidden();
  await expect.poll(async () => (await wordsInWindow(page))[0]).not.toBe(seen[0]);
  await page.waitForTimeout(300);

  const there = (await wordsInWindow(page)).slice(2, 12).join(" ");
  await page.reload();
  await waitUntilTapsCount(page); // the open book comes back by itself, at the beginning of the sentence
  await expect(async () => {
    expect((await wordsInWindow(page)).join(" ")).toContain(there);
  }).toPass();
});

test("a PDF scrolls from page to page, and the choice of its size is gone", async ({ page }) => {
  const file = makePdf({
    title: "The lighthouse",
    language: "en",
    pages: [["The sea was calm."], ["A ship came."], ["It was long."], ["It left."], ["The end."]],
  });
  await page.route(BOOK_FILE, (route) => route.fulfill({ body: Buffer.from(file) }));
  await page.goto("/reader/");
  await shelfOf(page).getByRole("button", { name: "The lighthouse" }).click();
  await waitUntilTapsCount(page);
  await expect(readerOf(page)).toContainText("Page 1 of 5");
  await openText(page);
  const sheet = page.locator('[data-screen="sheet.text"]');
  await expect(sheet.getByRole("group", { name: "Page size" })).toBeVisible();
  await sheet.getByRole("button", { name: "Scroll down" }).click();
  await expect(sheet.getByRole("group", { name: "Page size" })).toBeHidden();
  await closeSheets(page);
  const finger = await createRollFinger(page);
  await finger.push(1_200);
  await expect(readerOf(page)).toContainText(/Page [34] of 5/);
});

test("the text goes along with the voice, and the voice with the finger", async ({ page }) => {
  await openShelfWithBook(page);
  await openBook(page);
  await choose(page, "Scroll down");
  const finger = await createRollFinger(page);
  for (let time = 0; time < 3; time += 1) await finger.push(1_500);
  await page.waitForTimeout(300);
  await tapAt(page, 0.5);
  await readerOf(page).getByRole("button", { name: "More", exact: true }).click();
  const top = (await wordsInWindow(page)).slice(0, 5);
  await page.getByRole("button", { name: /^Read aloud/ }).click();
  const saying = async (): Promise<string> =>
    lettersOf((await page.evaluate(() => window.readerPage.voice.saying())) ?? "");
  /** The beginning of what is said stands in the window. */
  const expectSaidIsSeen = () =>
    expect(async () => {
      const said = await saying();
      expect(said).not.toBe("");
      expect(lettersOf((await wordsInWindow(page)).join(""))).toContain(said.slice(0, 20));
    }).toPass();
  await expectSaidIsSeen();
  // It begins with a sentence that begins in the window, so nothing has to move.
  expect((await wordsInWindow(page)).slice(0, 5)).toEqual(top);
  const [begun] = await wordsInWindow(page);
  // Some sentences are a word long. Forty are more than any window has.
  for (let sentence = 0; sentence < 40; sentence += 1) {
    if ((await wordsInWindow(page))[0] !== begun) break;
    const before = await saying();
    await page.evaluate(() => {
      window.readerPage.voice.finish();
    });
    await expect.poll(saying).not.toBe(before);
    await expectSaidIsSeen();
  }
  expect((await wordsInWindow(page))[0], "the text has gone on").not.toBe(begun);

  const before = await saying();
  await finger.push(2_500);
  await expect.poll(saying).not.toBe(before);
  await expectSaidIsSeen();
});

/** The letters alone: what is said has other blanks than the page. */
const lettersOf = (text: string): string => text.replace(/[^\p{L}\p{N}]/gu, "");
