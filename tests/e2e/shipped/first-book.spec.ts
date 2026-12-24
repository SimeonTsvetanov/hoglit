// The first book in the app as it ships, with its own service worker and its own storage: AC-22 of docs/SPEC.md. What the
// reading screen does in detail is tried in ../pages/reader.
import type { BrowserContext, Page } from "@playwright/test";
import { pick, sample } from "../support/given-files.ts";
import { PREPARED_BOOK } from "../support/go-to-screen.ts";
import {
  passFirstRunByHand,
  readShownWords,
  shelfOf,
  turnPage,
  waitUntilTapsCount,
} from "../support/open-book.ts";
import { openWithProfile } from "../support/profile.ts";
import { expect, test } from "../support/test.ts";
import { waitUntilKept } from "./versions.ts";

/** Opens a window of the app, as a reader does who types its address. */
async function openApp(browser: BrowserContext): Promise<Page> {
  const page = await browser.newPage();
  await page.goto("/");
  await expect(shelfOf(page).getByRole("heading", { level: 1 })).toBeVisible();
  return page;
}

/** The one visit with a connection: the first run, and the service worker keeps the app. Then the connection is gone. */
async function visitOnce(browser: BrowserContext): Promise<Page> {
  const page = await openApp(browser);
  await passFirstRunByHand(page);
  await waitUntilKept(page);
  await browser.setOffline(true);
  return page;
}

/** Opens the only book on the shelf, and returns the words of the page that it opens on. */
async function openOnlyBook(page: Page): Promise<string> {
  await shelfOf(page).locator("[data-book]").getByRole("button").first().click();
  await waitUntilTapsCount(page);
  await expect.poll(() => readShownWords(page)).not.toBe("");
  return readShownWords(page);
}

/** Returns the font of the page that is open, as the frame of the book has it. */
const readFont = (page: Page): Promise<string> | undefined =>
  page
    .frames()
    .find((one) => one.url() === "about:srcdoc")
    ?.evaluate(() => getComputedStyle(document.body).fontFamily);

test("after one visit a book is added, read and opened again at its page, all without a connection", async ({
  playwright,
  browserName,
  launchOptions,
  baseURL,
}, testInfo) => {
  const openBrowser = () =>
    openWithProfile(
      { playwright, browserName, launchOptions, baseURL },
      testInfo.outputPath("profile"),
    );
  const today = await openBrowser();
  const visit = await visitOnce(today);
  await pick(visit, [sample(PREPARED_BOOK)]);
  const beginning = await openOnlyBook(visit);
  await turnPage(visit);
  const left = await turnPage(visit);
  expect(left).not.toBe(beginning);
  await today.close();

  const tomorrow = await openBrowser();
  await tomorrow.setOffline(true);
  // Only its beginning is compared: the start of the browser may have brought the reading font, and then the page ends elsewhere.
  expect((await openOnlyBook(await openApp(tomorrow))).slice(0, 200)).toBe(left.slice(0, 200));
  await tomorrow.close();
});

test("the font of the pages comes with the first book, alone, and is there without a connection", async ({
  context,
}) => {
  const page = await openApp(context);
  await passFirstRunByHand(page);
  await waitUntilKept(page);
  const listKept = () =>
    page.evaluate(async () => (await caches.keys()).filter((name) => name.includes(":part:font-")));
  expect(await listKept()).toEqual([]);
  await pick(page, [sample(PREPARED_BOOK)]);
  await openOnlyBook(page);
  await expect.poll(() => readFont(page)).toBe('"Source Serif", serif');
  await expect.poll(listKept).toEqual([expect.stringContaining("font-source-serif")]);
  await page.close();

  await context.setOffline(true);
  const later = await openApp(context);
  await openOnlyBook(later);
  expect(await readFont(later)).toBe('"Source Serif", serif');
});

test("of two windows without a connection, the one that turned last says where the book opens", async ({
  context,
}) => {
  const first = await visitOnce(context);
  await pick(first, [sample(PREPARED_BOOK)]);
  await openOnlyBook(first);
  const second = await openApp(context);
  await openOnlyBook(second);

  await turnPage(second);
  await turnPage(second);
  const left = await turnPage(first);
  // The window that turned earlier is closed last, and must not take its own place for the newer one.
  await first.close();
  await second.close();
  expect(await openOnlyBook(await openApp(context))).toBe(left);
});
