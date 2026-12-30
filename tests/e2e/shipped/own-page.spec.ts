// A font and colours of the reader in the app as it ships: they are there after a restart without a connection, and the font can
// be taken away then too. What the sheets do in detail is tried in ../pages/reader.
import type { Locator, Page } from "@playwright/test";
import { pick, sample } from "../support/given-files.ts";
import { PREPARED_BOOK } from "../support/go-to-screen.ts";
import { keptFileNames } from "../support/kept-files.ts";
import { madeFont } from "../support/made-font.ts";
import {
  passFirstRunByHand,
  readerOf,
  shelfOf,
  tapAt,
  waitOutDoubleTap,
  waitUntilTapsCount,
} from "../support/open-book.ts";
import { expect, test } from "../support/test.ts";
import { waitUntilKept } from "./versions.ts";

const textSheet = (page: Page): Locator => page.locator('[data-screen="sheet.text"]');

const fontOf = (page: Page): Promise<string> =>
  page
    .frames()
    .find((one) => one.url() === "about:srcdoc")
    ?.evaluate(() => getComputedStyle(document.body).fontFamily)
    .catch(() => "") ?? Promise.resolve("");

/** Opens the only book on the shelf, and the sheet "Text" over it. */
async function openTextOfBook(page: Page): Promise<void> {
  await shelfOf(page).locator("[data-book]").getByRole("button").first().click();
  await waitUntilTapsCount(page);
  if ((await readerOf(page).getByRole("button", { name: "Text" }).count()) === 0) {
    await tapAt(page, 0.5);
  }
  await readerOf(page).getByRole("button", { name: "Text" }).click();
  await expect(textSheet(page)).toBeVisible();
}

test("a font and colours of the reader are there after a restart without a connection", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await passFirstRunByHand(page);
  await waitUntilKept(page);
  await pick(page, [sample(PREPARED_BOOK)]);
  await openTextOfBook(page);

  const opened = page.waitForEvent("filechooser");
  await textSheet(page).getByRole("button", { name: "Add a font" }).click();
  await (await opened).setFiles([madeFont("boxes.ttf", { family: "Boxes" })]);
  await expect.poll(() => fontOf(page)).toMatch(/^own-/);
  await textSheet(page).getByRole("button", { name: "Yours", exact: true }).click();
  await page.getByRole("slider", { name: "Lightness" }).press("Home");
  const ownPage = readerOf(page).locator('[data-page-colour="own"]').first();
  await expect(ownPage).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await page
    .locator('[data-screen="sheet.own-colours"]')
    .getByRole("button", { name: "Close" })
    .click();
  await expect(textSheet(page).getByRole("button", { name: "Change yours" })).toBeVisible();

  await context.setOffline(true);
  await page.goto("/");
  await openTextOfBook(page);
  await expect.poll(() => fontOf(page)).toMatch(/^own-/);
  await expect(ownPage).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await waitOutDoubleTap(page); // the row lies where "Text" was pressed a moment ago
  await textSheet(page).getByRole("button", { name: "Take “Boxes” away" }).click();
  await textSheet(page).getByRole("button", { name: "Close", exact: true }).click();
  await expect.poll(() => fontOf(page)).toBe('"Source Serif", serif');

  // It went for good when the sheet closed: only the book is left on the device.
  await expect.poll(async () => (await keptFileNames(page)).length).toBe(1);
  await page.goto("/");
  await openTextOfBook(page);
  await expect(textSheet(page).getByRole("button", { name: "Boxes" })).toHaveCount(0);
});
