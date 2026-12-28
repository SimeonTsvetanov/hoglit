// A word of the open book in the hand of a reader, with the bar that then stands on the page.
import type { Locator, Page } from "@playwright/test";
import { readerOf } from "./open-book.ts";
import { expect } from "./test.ts";

/** Returns the bar over what is selected, in either language. */
export const selectionBarOf = (page: Page): Locator =>
  readerOf(page).getByRole("group", { name: /^(Selected words|Избрани думи)$/ });

/** Where a word stands. */
interface Middle {
  readonly x: number;
  readonly y: number;
}

/**
 * Selects the word nearest to the middle of the page with two clicks, and returns it. It has at least four letters and
 * none is a capital, so that it is no name and a dictionary can have it.
 */
export async function selectWord(page: Page): Promise<string> {
  const box = await readerOf(page).locator("[data-book-pages]").boundingBox();
  const frame = page.frames().find((one) => one.url() === "about:srcdoc");
  const frameBox = await (await frame?.frameElement())?.boundingBox();
  if (box === null || frame === undefined || !frameBox) throw new Error("No book is open.");
  const word = await frame.evaluate(findWordNear, {
    x: box.x + box.width / 2 - frameBox.x,
    y: box.y + box.height * 0.4 - frameBox.y,
  });
  if (word === undefined) throw new Error("There is no word on the page.");
  await page.mouse.dblclick(word.x + frameBox.x, word.y + frameBox.y);
  await waitForSelectionBar(page);
  return (await frame.evaluate(() => getSelection()?.toString() ?? "")).trim();
}

/**
 * Waits until the bar is there and lies still. It slides in for a moment, and on a slow machine Playwright presses it on the way:
 * the button is gone from under the mouse before that is released, and nothing opens.
 */
async function waitForSelectionBar(page: Page): Promise<void> {
  const bar = selectionBarOf(page);
  await expect(bar).toBeVisible();
  await bar.evaluate(async (element) => {
    const sliding = element.closest(".reader-in-hand")?.getAnimations() ?? [];
    await Promise.allSettled(sliding.map(({ finished }) => finished));
  });
}

/** Runs in the page of the book. */
function findWordNear({ x, y }: Middle): Middle | undefined {
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let nearest: Middle | undefined;
  let least = Infinity;
  for (let text = texts.nextNode(); text !== null; text = texts.nextNode()) {
    for (const { index, 0: word } of (text.nodeValue ?? "").matchAll(
      /(?<![\p{L}’'-])\p{Ll}{4,}(?![\p{L}’'-])/gu,
    )) {
      const range = document.createRange();
      range.setStart(text, index);
      range.setEnd(text, index + word.length);
      const [first, second] = range.getClientRects();
      if (first === undefined || second !== undefined) continue; // cut in two at the end of a line
      const middle = { x: first.x + first.width / 2, y: first.y + first.height / 2 };
      const distance = Math.hypot(middle.x - x, middle.y - y);
      if (distance < least) [least, nearest] = [distance, middle];
    }
  }
  return nearest;
}
