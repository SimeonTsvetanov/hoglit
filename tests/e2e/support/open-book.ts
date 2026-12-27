// A book that is open in the app, as a reader sees and touches it. It asks the page for nothing that only a test page has, so
// it works in the app as it ships too.
import type { Locator, Page } from "@playwright/test";
import { LONGEST_PAUSE_MS } from "../../../app/src/shell/layers/index.ts";
import { expect } from "./test.ts";

/** Returns the shelf, which is always there. */
export const shelfOf = (page: Page): Locator => page.locator('[data-screen="main.shelf"]');
/** Returns the reading screen, which is there only while a book is open. */
export const readerOf = (page: Page): Locator => page.locator('[data-screen="full.reader"]');

/** Waits until the page of a book is drawn and a tap turns it. The page can be a picture, without a word. */
export async function waitUntilTapsCount(page: Page): Promise<void> {
  await expect(readerOf(page).locator('[aria-busy="false"]')).toBeVisible();
  await waitOutDoubleTap(page);
}

/** Waits until the next tap is one of its own and not the second half of a double tap (double-tap.ts). */
export const waitOutDoubleTap = (page: Page): Promise<void> =>
  page.waitForTimeout(LONGEST_PAUSE_MS + 100);

/** Taps the page of the book at this share of its width, from 0 at the left. */
export async function tapAt(page: Page, across: number): Promise<void> {
  const box = await readerOf(page).locator("[data-book-pages]").boundingBox();
  if (box === null) throw new Error("No book is open, so there is no page to tap.");
  await page.mouse.click(box.x + across * box.width, box.y + box.height / 2);
}

/** Goes through the first run as a new reader does who adds no book yet, in the language that the page has. */
export async function passFirstRunByHand(page: Page): Promise<void> {
  const firstRun = page.locator('[data-screen="main.first-run"]');
  // "Step 1 of 3": a build without a module can have fewer.
  const steps = Number((await firstRun.locator(".screen-progress").innerText()).at(-1));
  // A key and no click: what lies under the button would take a quick second tap for a double one (double-tap.ts).
  await firstRun
    .getByRole("button", { name: /^(Go on without a profile|Продължи без профил|Start|Започни)$/ })
    .press("Enter");
  for (let step = 2; step <= steps; step += 1) {
    await expect(firstRun.locator(".screen-progress")).toContainText(` ${String(step)} `);
    await firstRun.getByRole("button", { name: /^(Next|Напред|Later|По-късно)$/ }).press("Enter");
  }
  // The left page of a wide window has the hedgehog by itself.
  await expect(page.locator('[data-screen]:not([data-screen="companion.home"])')).toHaveCount(1);
}

/** Closes the sheets over the book, and waits until they are gone: until then a key belongs to them. */
export async function closeSheets(page: Page): Promise<void> {
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-screen^="sheet."]')).toHaveCount(0);
}

/**
 * Turns one page forward, as a tap on its right side does.
 *
 * @returns The words of the new page.
 */
export async function turnPage(page: Page): Promise<string> {
  const before = await readShownWords(page);
  await tapAt(page, 0.8);
  await expect.poll(() => readShownWords(page)).not.toBe(before);
  await waitUntilTapsCount(page);
  return readShownWords(page);
}

/** Turns over the title and the contents to a page full of text. */
export async function turnToText(page: Page): Promise<void> {
  const FULL = 250; // letters: the smallest phone has room for them
  while ((await turnPage(page)).length < FULL);
}

/** Returns the words that stand on the page now, or an empty text while there is none. */
export async function readShownWords(page: Page): Promise<string> {
  // The book lies in a frame without an address of its own. Its scripts are off, but a test may look into it.
  const frame = page.frames().find((one) => one.url() === "about:srcdoc");
  if (frame === undefined) return "";
  // The engine can take the frame away for the next chapter while we look.
  return frame.evaluate(listWordsInOpening).catch(() => "");
}

/**
 * Runs in the frame of the book. The frame is as wide as all pages of the chapter and is moved under an opening as wide as
 * one: two boxes further out. It is sent there as text, so it can use nothing from outside itself.
 */
function listWordsInOpening(): string {
  const around = window.frameElement?.getBoundingClientRect();
  const opening = window.frameElement?.parentElement?.parentElement?.getBoundingClientRect();
  const strip = window.frameElement?.parentElement;
  if (around === undefined || opening === undefined || strip == null) return "";
  // A page that has just turned still slides in: what is asked is where it comes to stand.
  const slide = new DOMMatrix(getComputedStyle(strip).transform).m41;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const words: string[] = [];
  while (walker.nextNode() !== null) {
    const node = walker.currentNode as Text; // because it shows nothing else
    for (const { index, 0: word } of node.data.matchAll(/\S+/g)) {
      range.setStart(node, index);
      range.setEnd(node, index + word.length);
      const box = [...range.getClientRects()].find(({ width }) => width > 0);
      const middle = box && around.left - slide + box.left + box.width / 2;
      if (middle !== undefined && middle >= opening.left && middle < opening.right) {
        words.push(word);
      }
    }
  }
  return words.join(" ");
}
