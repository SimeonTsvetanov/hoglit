// The way to any screen of the app. An address opens most of them. It names no book, so a screen that is nothing without one
// opens as for a reader: with a press on a cover.
import { readRecord } from "@app/samples";
import type { Locator, Page } from "@playwright/test";
import { listScreens, needsBook, type ScreenName } from "../../../app/src/shell/layers/index.ts";
import { opensOf } from "../../../app/src/shell/registry/index.ts";
import { SHARED_FILES } from "../../../app/src/shared-files.ts";
import { type FileToPick, pick, recording, sample, serveDictionary } from "./given-files.ts";
import { tapAt, turnToText, waitUntilTapsCount } from "./open-book.ts";
import { touchElsewhere } from "./pass-time.ts";
import { openFirstPicture, PICTURE_BOOK, PICTURE_BOOK_TITLE } from "./picture-book.ts";
import { selectionBarOf, selectWord } from "./select-word.ts";
import { BRINGING, expect } from "./test.ts";

/** The prepared book: a whole one, in letters that every browser has. */
export const PREPARED_BOOK = "alice";

/** The prepared recording. Its chapters have titles, one of them long. */
const PREPARED_RECORDING = "The Hedgehog at Sea";

/** The screens of a recording, each with the name of the button on `full.player` that opens it. */
const PLAYER_SCREENS: ReadonlyMap<ScreenName, RegExp | undefined> = new Map([
  ["full.player", undefined],
  ["sheet.chapters", /1/],
  ["sheet.speed", /^(Speed|Скорост)/],
  ["sheet.sleep", /^(Sleep timer|Таймер за сън)/],
]);

/** The screens of one book over the shelf, each with the button on the sheet of the book that leads there. */
const BOOK_SHEETS: ReadonlyMap<ScreenName, RegExp | undefined> = new Map([
  ["sheet.book", undefined],
  ["alert.remove-book", /^(Remove from the library|Махни от библиотеката)$/],
]);

/** The address of the app as it ships. The browser of the tests has no voices, so nothing is read aloud there. */
const SHIPPED = "/";

/** Which screen, and of which page. */
interface Destination {
  /** The address of the app, up to the `#`: `/` as it ships, `/app/` with every module awake. */
  readonly app: string;
  readonly name: ScreenName;
}

/** Opens a screen and waits until all of it is there, also the page of its book. */
export async function goToScreen(page: Page, { app, name }: Destination): Promise<Locator> {
  const screen = page.locator(`[data-screen="${name}"]`);
  if (PLAYER_SCREENS.has(name)) {
    await page.goto(`${app}#main.shelf`);
    await (await addPreparedRecording(page)).click();
    const button = PLAYER_SCREENS.get(name);
    const player = page.locator('[data-screen="full.player"]');
    await expect(player).toBeAttached();
    await expect(page.locator(".flight")).toHaveCount(0);
    await expect(player.getByRole("button", { name: /^(Play|Пусни)$/ })).toBeVisible();
    // By key, as below: on the open Fold the cover lies where the chapter button comes.
    if (button) await player.getByRole("button", { name: button }).first().press("Enter");
  } else if (BOOK_SHEETS.has(name)) {
    await page.goto(`${app}#main.shelf`);
    await addPreparedBook(page);
    // A key and no click: a button of the sheet can lie under this one, and would take a quick tap for a double one (double-tap.ts).
    await page.locator(".library-more").press("Enter");
    const button = BOOK_SHEETS.get(name);
    const sheet = page.locator('[data-screen="sheet.book"]');
    if (button) await sheet.getByRole("button", { name: button }).click();
  } else if (name === "sheet.voice" && app !== SHIPPED) {
    await page.goto(`${app}#main.shelf`);
    await (await addPreparedBook(page)).click();
    await openVoiceSheet(page);
  } else if (name === "sheet.word") {
    await page.goto(`${app}#main.shelf`);
    await (await addPreparedBook(page)).click();
    await openWordSheet(page);
  } else if (name === "alert.add-shared") {
    await page.goto(`${app}#main.shelf`);
    await letShareWait(page);
    await page.reload();
  } else if (name === "alert.picture") {
    await page.goto(`${app}#main.shelf`);
    await addFile(page, PICTURE_BOOK);
    await coverOf(page, PICTURE_BOOK_TITLE).click();
    await openFirstPicture(page);
  } else if (name === "alert.bringing") {
    await page.goto(`${app}#main.shelf`);
    await letBookHang(page);
  } else if (needsBook(name)) {
    await page.goto(`${app}#main.shelf`);
    await (await addPreparedBook(page)).click();
    await expect(screen.locator('[aria-busy="true"]')).toHaveCount(0);
  } else {
    await page.goto(`${app}#${name}`);
  }
  await expect(screen.getByRole("heading", { level: 1 })).toBeVisible();
  // The hedgehog that opens a book lies over the page for a second.
  await expect(page.locator(".flight")).toHaveCount(0);
  return screen;
}

/** Has the open book read aloud, and falls silent: the choices are about a voice, and a test wants a page that rests. */
async function openVoiceSheet(page: Page): Promise<void> {
  const reader = page.locator('[data-screen="full.reader"]');
  await waitUntilTapsCount(page);
  await tapAt(page, 0.5);
  await reader.getByRole("button", { name: /^(More|Още)$/ }).click();
  await page.getByRole("button", { name: /^(Read aloud|Прочети на глас)/ }).click();
  await reader.getByRole("button", { name: /^(Pause|Пауза)$/ }).click();
  await reader.getByRole("button", { name: /^(Voice, speed|Глас, скорост)/ }).click();
}

/** Looks a word up in our own dictionary, which comes for it. */
async function openWordSheet(page: Page): Promise<void> {
  await serveDictionary(page);
  await waitUntilTapsCount(page);
  await turnToText(page);
  await selectWord(page);
  await selectionBarOf(page)
    .getByRole("button", { name: /^(Dictionary|Речник)$/ })
    .click();
  const sheet = page.locator('[data-screen="sheet.word"]');
  await sheet.getByRole("button", { name: /^(Get the English|Вземи английския)/ }).click();
  // The whole dictionary is unpacked and kept first: on a slow computer longer than the usual five seconds.
  await expect(sheet.locator(".lookup-source")).toBeVisible({ timeout: 20_000 });
}

/** Picks a book whose bytes never come, so that it stays on its way. */
async function letBookHang(page: Page): Promise<void> {
  await page.removeLocatorHandler(page.locator(BRINGING));
  await page.evaluate(() => {
    Blob.prototype.arrayBuffer = () => new Promise(() => undefined);
  });
  await pick(page, [sample(PREPARED_BOOK)]);
}

/** Puts two files where the service worker puts what another app shares. The app asks about them at its next start. */
const letShareWait = (page: Page): Promise<void> =>
  page.evaluate(async ({ store, address }) => {
    const waiting = await caches.open(store);
    for (const [place, name] of [
      "A letter from the lighthouse at the end of the bay.epub",
      "2.mp3",
    ].entries()) {
      await waiting.put(
        `${address}/1-${String(place)}/${encodeURIComponent(name)}`,
        new Response("x"),
      );
    }
  }, SHARED_FILES);

/** Adds the prepared book to the shelf that is open. Returns its cover, which is a button. */
async function addPreparedBook(page: Page): Promise<Locator> {
  await addFile(page, sample(PREPARED_BOOK));
  return coverOf(page, readRecord(PREPARED_BOOK).title);
}

/** Adds the prepared recording in the same way. */
async function addPreparedRecording(page: Page): Promise<Locator> {
  const chapters = ["A letter from the lighthouse at the end of the bay", "Storm", "Home"];
  await addFile(
    page,
    recording("sea.mp3", {
      seconds: 90,
      title: PREPARED_RECORDING,
      author: "Somebody",
      chapters: chapters.map((title, at) => ({ title, startsAt: at * 30 })),
    }),
  );
  return coverOf(page, PREPARED_RECORDING);
}

async function addFile(page: Page, file: FileToPick): Promise<void> {
  await pick(page, [file]);
  // The answer leaves by itself after some seconds. Nobody has to wait for that, and it would move the cover below it.
  const answer = page.locator(".library-added");
  await expect(answer).toBeVisible();
  await touchElsewhere(page);
  await expect(answer).toHaveCount(0);
}

function coverOf(page: Page, title: string): Locator {
  return page.locator('[data-screen="main.shelf"]').getByRole("button", { name: title });
}

/**
 * Lists the screens of an app that a reader can come to. The way to a screen that shows a book begins on the shelf, and
 * without an engine that opens books there is neither "Add book" nor a cover to press.
 *
 * @param running - The modules that are on.
 */
export function listReachable(running: Parameters<typeof listScreens>[0]): readonly ScreenName[] {
  const screens = listScreens(running);
  const canOpenBooks =
    screens.includes("main.shelf") && running.some((module) => opensOf(module) !== undefined);
  return screens.filter((name) => canOpenBooks || !needsBook(name));
}
