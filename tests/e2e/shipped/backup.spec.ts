// A backup with the books, in the app as it ships: from one device to another one, with their own storage and their own folder for
// files. The screens are tried in ../pages/prepared-app/feature.backup.spec.ts.
import { readFile } from "node:fs/promises";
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
import { openFromMenu } from "../support/open-from-menu.ts";
import { expect, test } from "../support/test.ts";

const sheet = (page: Page, name: "backup" | "restore") =>
  page.locator(`[data-screen="sheet.${name}"]`);

/** Opens the app on a device that has never seen it. */
async function openApp(device: BrowserContext): Promise<Page> {
  const page = await device.newPage();
  await page.goto("/");
  await expect(shelfOf(page)).toBeAttached();
  return page;
}

/** Opens the only book on the shelf, and returns the words of the page that it opens on. */
async function openOnlyBook(page: Page): Promise<string> {
  await shelfOf(page).locator("[data-book]").getByRole("button").first().click();
  await waitUntilTapsCount(page);
  await expect.poll(() => readShownWords(page)).not.toBe("");
  return readShownWords(page);
}

test("a book moves to another device with its place, and opens there at once", async ({
  browser,
}) => {
  test.setTimeout(60_000); // because two devices begin anew here: 23 to 28 seconds on a machine of GitHub, where 30 is the usual limit
  const [phone, tablet] = [await browser.newContext(), await browser.newContext()];
  const old = await openApp(phone);
  await passFirstRunByHand(old);
  await pick(old, [sample(PREPARED_BOOK)]);
  await openOnlyBook(old);
  await turnPage(old);
  const left = await turnPage(old);
  await old.goto("/#main.shelf");
  await openFromMenu(old, "Settings");
  await old.getByRole("button", { name: /^Save a backup/ }).click();
  await sheet(old, "backup").getByRole("button", { name: "With the books" }).click();
  const save = sheet(old, "backup").getByRole("button", { name: "Save the file" });
  await expect(save).toBeEnabled();
  const [download] = await Promise.all([old.waitForEvent("download"), save.click()]);
  const buffer = await readFile(await download.path());
  await phone.close();

  const fresh = await openApp(tablet);
  await passFirstRunByHand(fresh);
  await openFromMenu(fresh, "Settings");
  await fresh.getByRole("button", { name: /^Restore a backup/ }).click();
  await pick(fresh, [{ name: "a.zip", mimeType: "", buffer }], "Choose the file");
  const restoring = sheet(fresh, "restore");
  await expect(restoring.getByRole("listitem").first()).toHaveText("1 book with its file");
  await restoring.getByRole("button", { name: "Restore" }).click();
  await restoring.getByRole("button", { name: "Open the app" }).click();
  expect(await openOnlyBook(fresh)).toBe(left);
  await tablet.close();
});
