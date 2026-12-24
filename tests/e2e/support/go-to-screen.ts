// The way to any screen of the app. An address opens most of them. It names no book, so a screen that is nothing without one
// opens as for a reader: with a press on a cover.
import { readRecord } from "@app/samples";
import type { Locator, Page } from "@playwright/test";
import { listScreens, needsBook, type ScreenName } from "../../../app/src/shell/layers/index.ts";
import { opensOf } from "../../../app/src/shell/registry/index.ts";
import { pick, sample } from "./given-files.ts";
import { expect } from "./test.ts";

/** The prepared book: a whole one, in letters that every browser has. */
export const PREPARED_BOOK = "alice";

/** Which screen, and of which page. */
interface Destination {
  /** The address of the app, up to the `#`: `/` as it ships, `/app/` with every module awake. */
  readonly app: string;
  readonly name: ScreenName;
}

/** Opens a screen and waits until all of it is there, also the page of its book. */
export async function goToScreen(page: Page, { app, name }: Destination): Promise<Locator> {
  const screen = page.locator(`[data-screen="${name}"]`);
  if (needsBook(name)) {
    await page.goto(`${app}#main.shelf`);
    await (await addPreparedBook(page)).click();
    await expect(screen.locator('[aria-busy="true"]')).toHaveCount(0);
  } else {
    await page.goto(`${app}#${name}`);
  }
  await expect(screen.getByRole("heading", { level: 1 })).toBeVisible();
  return screen;
}

/** Adds the prepared book to the shelf that is open. Returns its cover, which is a button. */
async function addPreparedBook(page: Page): Promise<Locator> {
  await pick(page, [sample(PREPARED_BOOK)]);
  // The answer leaves by itself after some seconds. Nobody has to wait for that, and it would move the cover below it.
  const answer = page.locator(".library-import--leaves");
  await answer.evaluate((element) => {
    for (const animation of element.getAnimations()) animation.finish();
  });
  await expect(answer).toHaveCount(0);
  const { title } = readRecord(PREPARED_BOOK);
  return page.locator('[data-screen="main.shelf"]').getByRole("button", { name: title });
}

/**
 * Lists the screens of an app that a reader can come to. The way to a screen that shows a book begins on the shelf, and
 * without an engine that opens books there is neither "Add" nor a cover to press.
 *
 * @param running - The modules that are on.
 */
export function listReachable(running: Parameters<typeof listScreens>[0]): readonly ScreenName[] {
  const screens = listScreens(running);
  const canOpenBooks =
    screens.includes("main.shelf") && running.some((module) => opensOf(module) !== undefined);
  return screens.filter((name) => canOpenBooks || !needsBook(name));
}
