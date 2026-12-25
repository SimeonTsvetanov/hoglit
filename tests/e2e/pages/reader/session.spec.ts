// What is recorded of a book that is read in a real browser, with the real engine and a clock that the test sets. The rules
// are tested beside the code, in app/src/features/reader.
import { readRecord, type SoundBookName } from "@app/samples";
import type { Page } from "@playwright/test";
import { readerOf, shelfOf, tapAt, waitUntilTapsCount } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import {
  openBook,
  openShelfWithBook,
  setHidden,
  turnForward,
  waitForPage,
  wordsOn,
} from "./open-book.ts";

test.use({ timezoneId: "Europe/Sofia" });

/** 2026-12-23, 20:00 in Sofia. */
const EVENING = Date.UTC(2026, 11, 23, 18);
/** Longer than anybody waits for a page. */
const LAST_PAGE_STAYS_MS = 1_500;

const heard = (page: Page) => page.evaluate(() => window.readerPage.heard());

/** Opens the shelf with a book at that hour. Returns the function that moves the clock; everything else goes on as it does. */
async function startEvening(page: Page, book?: SoundBookName) {
  let now = EVENING;
  const setClock = (): Promise<void> =>
    page.evaluate((time) => {
      window.readerPage.setClock(time);
    }, now);
  await openShelfWithBook(page, book);
  await setClock();
  return async (seconds: number): Promise<void> => {
    now += seconds * 1_000;
    await setClock();
  };
}

/** Taps for the next page and says whether it came: on the last one nothing does. */
async function hasTurned(page: Page, words: string): Promise<boolean> {
  await tapAt(page, 0.8);
  return page
    .waitForFunction((before) => window.readerPage.shownWords() !== before, words, {
      timeout: LAST_PAGE_STAYS_MS,
    })
    .then(
      () => true,
      () => false,
    );
}

/** Turns to the end of the book. Returns how many pages were turned. */
async function turnToEnd(page: Page, beforeTurn: () => Promise<void>): Promise<number> {
  for (let turns = 0; ; turns += 1) {
    const words = await wordsOn(page);
    await beforeTurn();
    // Twice: a tap in the very moment in which the next chapter takes the place of this one can be lost.
    if (!(await hasTurned(page, words)) && !(await hasTurned(page, words))) return turns;
  }
}

async function closeBook(page: Page): Promise<void> {
  const before = (await heard(page)).sessions.length;
  await page.goBack();
  await expect(readerOf(page)).toHaveCount(0);
  await expect.poll(async () => (await heard(page)).sessions.length).toBe(before + 1);
}

test("an evening with a book is one session with every field, without the time out of sight", async ({
  page,
}) => {
  const pass = await startEvening(page);
  await openBook(page);
  const from = await wordsOn(page);
  await pass(60);
  await turnForward(page, 1);
  await pass(60);
  await turnForward(page, 1);
  await setHidden(page, true);
  await pass(600);
  await setHidden(page, false);
  await pass(30);
  await closeBook(page);

  const to = await page.evaluate(() => window.readerPage.keptPlace());
  const { sessions } = await heard(page);
  expect(from).not.toBe("");
  expect(sessions).toEqual([
    {
      id: expect.stringMatching(/^[\da-f-]{36}$/),
      version: 16,
      editionId: expect.stringMatching(/^[\da-f]{64}$/),
      mode: "read",
      startedAt: EVENING,
      endedAt: EVENING + 750_000,
      day: "2026-12-23",
      timeZone: "Europe/Sofia",
      utcOffsetMinutes: 120,
      activeSeconds: 150,
      idleSeconds: 600,
      from: expect.objectContaining({ chapter: 0, charactersBefore: 0 }),
      to,
      words: expect.any(Number),
      wordSeconds: 120,
      audioSeconds: 0,
      playbackSpeed: null,
      appVersion: expect.stringMatching(/^\/assets\/.*\.js$/),
    },
  ]);
  expect(sessions[0]?.words).toBeGreaterThan(0);
});

test("a book that opens out of sight counts from the moment when it is seen", async ({ page }) => {
  const pass = await startEvening(page);
  await setHidden(page, true);
  await openBook(page);
  await pass(60);
  await setHidden(page, false);
  await pass(20);
  await closeBook(page);
  expect((await heard(page)).sessions).toMatchObject([{ activeSeconds: 20, idleSeconds: 60 }]);
});

test("skipping through a book of twenty chapters reads none of them and does not finish it", async ({
  page,
}) => {
  const pass = await startEvening(page, "childs-garden");
  await openBook(page, readRecord("childs-garden").title);
  const turns = await turnToEnd(page, () => pass(1));
  await closeBook(page);
  expect(turns).toBeGreaterThan(10);
  const { endedChapters, finished, sessions } = await heard(page);
  expect({ endedChapters, finished, words: sessions[0]?.words }).toEqual({
    endedChapters: 0,
    finished: 0,
    words: 0,
  });
});

test("reading the same book ends its chapters and finishes it, once also when it is opened again", async ({
  page,
}) => {
  const pass = await startEvening(page, "childs-garden");
  const { title } = readRecord("childs-garden");
  await openBook(page, title);
  const turns = await turnToEnd(page, () => pass(60));
  await closeBook(page);
  const first = await heard(page);
  expect(first.finished).toBe(1);
  expect(first.endedChapters).toBeGreaterThan(5);
  // One turn can end two short poems, and is still one event. The last one ends with the book, in no turn of its own.
  expect(first.endedChapters).toBeLessThanOrEqual(turns + 1);

  await openBook(page, title);
  await pass(60);
  await tapAt(page, 0.1);
  await expect
    .poll(() => page.evaluate(() => window.readerPage.keptPlace()))
    .not.toEqual(first.sessions[0]?.to);
  await turnToEnd(page, () => pass(60));
  await closeBook(page);
  expect((await heard(page)).finished).toBe(1);
});

test("a book without chapters is finished, and no chapter of it ends", async ({ page }) => {
  const pass = await startEvening(page, "magi");
  await shelfOf(page)
    .getByRole("button", { name: readRecord("magi").title })
    .click();
  await waitUntilTapsCount(page);
  await turnToEnd(page, () => pass(60));
  await closeBook(page);
  const { endedChapters, finished } = await heard(page);
  expect({ endedChapters, finished }).toEqual({ endedChapters: 0, finished: 1 });
});

test("a page that ends without a word loses nothing that was counted before it was last out of sight", async ({
  page,
}) => {
  const pass = await startEvening(page);
  await openBook(page);
  await pass(60);
  await turnForward(page, 1);
  await setHidden(page, true);
  await expect
    .poll(async () => (await heard(page)).openSessions)
    .toMatchObject([{ activeSeconds: 60 }]);
  await page.reload();
  await waitForPage(page);
  await expect
    .poll(async () => (await heard(page)).sessions)
    .toMatchObject([{ activeSeconds: 60, idleSeconds: 0 }]);
});
