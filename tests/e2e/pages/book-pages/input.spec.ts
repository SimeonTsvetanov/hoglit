// What the reader does with his hands reaches the app, although the frame may run no script. In Chromium that was known
// (docs/adr/002-how-a-page-of-a-book-is-shown.md); for WebKit see its bug 218086. So here is only real input: the browser
// itself taps, presses and drags.
//
// A tap and a key are passed on by engine.pages. Of a link and a selection the app hears nothing yet: page.ts listens for them
// in the frame, as pass-on-input.ts will, to show that the locked frame does not swallow them.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { showChapter } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

const CHAPTER = `<html xmlns="http://www.w3.org/1999/xhtml" lang="en"><body>
<p id="text">Once there was a sea, and it is there still, and no <span id="word">hedgehog</span> has ever counted its waves.</p>
<p><a id="link" href="https://hostile.invalid/link">A link to the outside</a></p>
<details><summary id="summary">A part that opens</summary><p>It is open.</p></details>
</body></html>`;

/** Every tap is a touch where the test says so, and a mouse elsewhere. */
test.use({ hasTouch: true });

test.beforeEach(async ({ page }) => {
  await openPage(page, { hasPolicy: true });
  await showChapter(page, CHAPTER);
});

const heardOn = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() => window.bookPages.heard);

const pointOn = (page: Page, selector: string): Promise<{ x: number; y: number }> =>
  page.evaluate((wanted) => window.bookPages.pointOn(wanted), selector);

/** Returns what is told of a tap at this point: where it was, across the window. */
async function tapAt(page: Page, x: number): Promise<string> {
  const width = await page.evaluate(() => document.documentElement.clientWidth);
  return `tap ${(x / width).toFixed(2)}`;
}

test("a tap of a finger arrives, once, with its place across the window", async ({ page }) => {
  const { x, y } = await pointOn(page, "#text");
  await page.touchscreen.tap(x, y);
  await expect.poll(() => heardOn(page)).toEqual([await tapAt(page, x)]);
});

test("a click on the margin beside the text arrives too", async ({ page }) => {
  const { y } = await pointOn(page, "#text");
  await page.mouse.click(2, y);
  await expect.poll(() => heardOn(page)).toEqual([await tapAt(page, 2)]);
});

test("the place of a tap counts from the edge of the host, not of the window", async ({ page }) => {
  await page.evaluate(() => {
    const host = document.querySelector("main");
    if (host !== null) host.style.marginLeft = "200px";
  });
  const { x, y } = await pointOn(page, "#text");
  await page.mouse.click(x, y);
  const width = await page.evaluate(() => document.documentElement.clientWidth - 200);
  await expect.poll(() => heardOn(page)).toEqual([`tap ${((x - 200) / width).toFixed(2)}`]);
});

test("a tap on a link arrives, and the page stays where it is", async ({ page }) => {
  const { x, y } = await pointOn(page, "#link");
  await page.touchscreen.tap(x, y);
  await expect.poll(() => heardOn(page)).toHaveLength(2);
  expect([...(await heardOn(page))].toSorted()).toEqual(["link", await tapAt(page, x)]);
  expect(await page.evaluate(() => window.bookPages.shownPage().body.textContent)).toContain("sea");
});

test("a key pressed in the book goes on from the host, and who takes it keeps it", async ({
  page,
}) => {
  const { x, y } = await pointOn(page, "#text");
  await page.mouse.click(x, y); // the focus is in the frame now
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(() => heardOn(page))
    .toEqual([expect.stringMatching(/^tap/), "key ArrowRight", "the browser leaves the key alone"]);
});

test("a key goes on with the keys that are held", async ({ page }) => {
  const { x, y } = await pointOn(page, "#text");
  await page.mouse.click(x, y);
  await page.keyboard.press("Control+ArrowRight");
  await expect.poll(() => heardOn(page)).toContain("key Control+ArrowRight");
});

test("a selected word arrives, and selecting it is no tap", async ({ page }) => {
  const { x, y } = await pointOn(page, "#word");
  await page.mouse.dblclick(x, y);
  // The first click of the two is told: nobody knows yet that another one follows. The second selects, and is not.
  await expect.poll(() => heardOn(page)).toEqual([await tapAt(page, x), "selection"]);
  const selected = await page.evaluate(() =>
    window.bookPages.shownPage().getSelection()?.toString().trim(),
  );
  expect(selected).toBe("hedgehog");
});

test("a tap that opens a part of the text is not told", async ({ page }) => {
  const { x, y } = await pointOn(page, "#summary");
  await page.mouse.click(x, y);
  await expect
    .poll(() => page.evaluate(() => window.bookPages.shownPage().querySelector("details")?.open))
    .toBe(true);
  expect(await heardOn(page)).toEqual([]);
});

test("a key that opens a part of the text is not told, and another one there is", async ({
  page,
}) => {
  const isPartOpen = () =>
    page.evaluate(() => window.bookPages.shownPage().querySelector("details")?.open);
  await page.evaluate(() => {
    window.bookPages.shownPage().querySelector("summary")?.focus();
  });
  await page.keyboard.press("Enter");
  await expect.poll(isPartOpen).toBe(true);
  await page.keyboard.press("Space");
  await expect.poll(isPartOpen).toBe(false);
  expect(await heardOn(page)).toEqual([]);

  await page.keyboard.press("ArrowRight");
  await expect.poll(() => heardOn(page)).toContain("key ArrowRight");
});
