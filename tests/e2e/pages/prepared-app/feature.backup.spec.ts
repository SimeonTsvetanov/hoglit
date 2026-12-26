// The backup as a reader meets it: saved in Settings, and brought back into an app that has never been used. What becomes of each
// kind of record is tested without a browser in app/test/backup.test.ts, and the books in tests/e2e/shipped/backup.spec.ts.
import { readFile } from "node:fs/promises";
import { COMPANION_NAME, COMPANION_NAME_ID } from "@app/core/companion";
import { INTERNAL_ID } from "@app/core/contracts";
import type { Page } from "@playwright/test";
import { type FileToPick, letter, pick } from "../../support/given-files.ts";
import { openFromMenu } from "../../support/open-from-menu.ts";
import { expect, test } from "../../support/test.ts";
import { type Cell, openShelf, readFor, shelfOf } from "./kept-reading.ts";

const sheet = (page: Page, name: "backup" | "restore") =>
  page.locator(`[data-screen="sheet.${name}"]`);
const firstRun = (page: Page) => page.locator('[data-screen="main.first-run"]');

const NAME: Cell = [
  `${INTERNAL_ID}:${COMPANION_NAME.name}:${COMPANION_NAME_ID}`,
  { id: COMPANION_NAME_ID, version: COMPANION_NAME.version, name: "Thistle" },
];
/** Three days of reading: enough for a level, and a different number for each thing that is shown. */
const READING = [readFor(60, 0), readFor(60, 1), readFor(120, 2), NAME];

/** Saves a backup of an app in which this was kept, and returns the file. */
async function saveBackup(page: Page, cells: readonly Cell[] = READING): Promise<FileToPick> {
  await openShelf(page, cells);
  await openFromMenu(page, "Settings");
  await page.getByRole("button", { name: /^Save a backup/ }).click();
  const save = sheet(page, "backup").getByRole("button", { name: "Save the file" });
  await expect(save).toBeEnabled();
  const [download] = await Promise.all([page.waitForEvent("download"), save.click()]);
  const name = download.suggestedFilename();
  await expect(sheet(page, "backup").getByRole("status")).toContainText(name);
  return { name, mimeType: "", buffer: await readFile(await download.path()) };
}

/** Opens the app as somebody who has just installed it. */
async function openNew(page: Page, search = ""): Promise<void> {
  await page.evaluate(() => {
    sessionStorage.clear();
  });
  await page.goto(`/prepared-app/${search}`);
  await expect(firstRun(page)).toBeVisible();
}

/** Goes from the first run to the summary of this file. */
async function chooseBackup(page: Page, file: FileToPick): Promise<void> {
  await firstRun(page).getByRole("button", { name: "I already have a hedgehog" }).click();
  await pick(page, [file], "Choose the file");
}

test("a reader with a backup skips the first run, and has everything back", async ({ page }) => {
  const file = await saveBackup(page);
  expect(file.name).toBe("Hoglit backup 2026-12-23.zip");
  await openNew(page);
  await chooseBackup(page, file);
  const restoring = sheet(page, "restore");
  await expect(
    restoring.getByRole("heading", { name: "Backup of December 23, 2026" }),
  ).toBeVisible();
  await expect(restoring.getByRole("listitem")).toHaveText(["4 hours of reading"]);
  await restoring.getByRole("button", { name: "Restore" }).click();
  await expect(restoring.getByRole("status")).toHaveText("Everything is back.");
  await restoring.getByRole("button", { name: "Open the app" }).click();

  await expect(shelfOf(page)).toBeVisible();
  await expect(firstRun(page)).toHaveCount(0);
  await expect(page.locator("[data-screen]").getByText("Thistle").first()).toBeVisible();
});

test("the app begins anew also when the sheet is closed with Escape", async ({ page }) => {
  const file = await saveBackup(page);
  await openNew(page);
  await chooseBackup(page, file);
  await sheet(page, "restore").getByRole("button", { name: "Restore" }).click();
  await expect(sheet(page, "restore").getByRole("status")).toHaveText("Everything is back.");
  await page.keyboard.press("Escape");
  await expect(firstRun(page)).toHaveCount(0);
  await expect(page.locator("[data-screen]").getByText("Thistle").first()).toBeVisible();
});

test("a file that is no backup, and one that is cut off, are refused in words", async ({
  page,
}) => {
  const file = await saveBackup(page);
  await openNew(page);
  await chooseBackup(page, letter());
  const restoring = sheet(page, "restore");
  await expect(restoring.getByRole("alert")).toContainText("This file is not a Hoglit backup.");
  await pick(page, [{ ...file, buffer: file.buffer.subarray(0, -40) }], "Choose the file");
  await expect(restoring.getByRole("alert")).toContainText("This backup is damaged or not whole.");
  // And the right one still comes after them.
  await pick(page, [file], "Choose the file");
  await expect(restoring.getByRole("button", { name: "Restore" })).toBeVisible();
  await expect(restoring.getByRole("alert")).toHaveCount(0);
});

test("an entry that cannot be read is left out, and the reader hears of it", async ({ page }) => {
  const [key, hour] = readFor(60, 5);
  const file = await saveBackup(page, [...READING, [key, { ...hour, activeSeconds: "sixty" }]]);
  await openNew(page);
  await chooseBackup(page, file);
  const restoring = sheet(page, "restore");
  await restoring.getByRole("button", { name: "Restore" }).click();
  await expect(restoring.getByRole("status")).toContainText("1 entry in the file was damaged");
});

test("when nothing can be written the reader hears it, and the first run stays", async ({
  page,
}) => {
  const file = await saveBackup(page);
  await openNew(page, "?storage=unwritable");
  await chooseBackup(page, file);
  const restoring = sheet(page, "restore");
  await restoring.getByRole("button", { name: "Restore" }).click();
  await expect(restoring.getByRole("alert")).toBeVisible();
  await expect(restoring.getByRole("button", { name: "Restore" })).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(firstRun(page)).toBeVisible();
});

test("without the module there is neither the section nor the button", async ({ page }) => {
  await page.goto("/prepared-app/?without=feature.backup");
  await expect(firstRun(page).getByRole("button", { name: "Start" })).toBeVisible();
  await expect(firstRun(page).getByRole("button", { name: /hedgehog/ })).toHaveCount(0);
  await page.goto("/prepared-app/?without=feature.backup#main.settings");
  await expect(page.getByRole("region", { name: "Privacy" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Backup" })).toHaveCount(0);
});
