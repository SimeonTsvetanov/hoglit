// The converter in the app as it ships: a book of the device and one of the shelf become new files, and the app itself can read
// what it has written.
import { readFile } from "node:fs/promises";
import type { Locator, Page } from "@playwright/test";
import { pick, recording, sample } from "../support/given-files.ts";
import { passFirstRunByHand, shelfOf } from "../support/open-book.ts";
import { openFromMenu } from "../support/open-from-menu.ts";
import { expect, test } from "../support/test.ts";

const sheetOn = (page: Page): Locator => page.locator('[data-screen="sheet.convert"]');

async function openConverter(page: Page): Promise<Locator> {
  await openFromMenu(page, "Convert a book");
  await expect(sheetOn(page).getByRole("button", { name: "Choose a file" })).toBeVisible();
  return sheetOn(page);
}

/** Presses Convert and then Save, and returns the name and the bytes of the new file. */
async function convert(page: Page): Promise<{ readonly name: string; readonly buffer: Buffer }> {
  const sheet = sheetOn(page);
  await sheet.getByRole("button", { name: "Convert", exact: true }).click();
  await expect(sheet.locator(".bringing-work svg")).toBeVisible(); // the hedgehog brings it
  const save = sheet.getByRole("button", { name: "Save the file" });
  await expect(save).toBeVisible({ timeout: 10_000 });
  const [download] = await Promise.all([page.waitForEvent("download"), save.click()]);
  await expect(sheet.getByText(/^Saved: /)).toBeVisible();
  return { name: download.suggestedFilename(), buffer: await readFile(await download.path()) };
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await passFirstRunByHand(page);
});

test("a file becomes an EPUB for a small screen, and that one opens again", async ({ page }) => {
  const sheet = await openConverter(page);
  await pick(page, [sample("magi")], "Choose a file");
  await expect(sheet.getByRole("heading", { name: "The Gift of the Magi" })).toBeVisible();
  await sheet.getByRole("button", { name: "Small" }).click();
  const { name, buffer } = await convert(page);
  expect(name).toBe("The Gift of the Magi - O. Henry (Small).epub");
  await expect(sheet.getByText("1 picture repaired.")).toBeVisible();

  await sheet.getByRole("button", { name: "Convert another one" }).click();
  await pick(page, [{ name, mimeType: "", buffer }], "Choose a file");
  await expect(sheet.getByRole("heading", { name: "The Gift of the Magi" })).toBeVisible();
});

test("a book of the shelf becomes a text, without a question about pictures", async ({ page }) => {
  await pick(page, [sample("alice")]);
  await expect(shelfOf(page).locator("[data-book]")).toHaveCount(1);
  await openConverter(page);
  const sheet = sheetOn(page);
  await sheet.getByRole("button", { name: /^Alice's Adventures/ }).click();
  await sheet.getByRole("button", { name: "More formats" }).click();
  await sheet.getByRole("button", { name: /^Text/ }).click();
  await expect(sheet.getByText("Repair pictures and cover")).toHaveCount(0);
  const { name, buffer } = await convert(page);
  expect(name).toMatch(/^Alice's Adventures.*\.txt$/);
  expect(buffer.toString("utf8")).toContain("Down the Rabbit-Hole");
});

test("a file that is no book is refused, and another one can be chosen", async ({ page }) => {
  const sheet = await openConverter(page);
  await pick(
    page,
    [{ name: "a.epub", mimeType: "", buffer: Buffer.from("\0no book") }],
    "Choose a file",
  );
  await expect(sheet.getByRole("alert")).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Choose a file" })).toBeVisible();
});

test("three recordings become one with chapters, and that one a file for each", async ({
  page,
}) => {
  const sheet = await openConverter(page);
  const parts = [1, 2, 3].map((part) =>
    recording(`The Pond ${String(part)}.mp3`, { seconds: 4, title: `Part ${String(part)}` }),
  );
  await pick(page, parts, "Choose a file");
  await expect(sheet.getByRole("button", { name: /^MP3 by chapter/ })).toBeVisible();
  await expect(sheet.getByText("Repair pictures and cover")).toHaveCount(0);
  await sheet.getByRole("button", { name: /^MP3 One file/ }).click();
  const one = await convert(page);
  expect(one.name).toMatch(/\.mp3$/);
  await expect(sheet.getByText(/^3 parts\. The sound is exactly the same\./)).toBeVisible();

  await sheet.getByRole("button", { name: "Convert another one" }).click();
  await pick(page, [{ ...one, mimeType: "" }], "Choose a file");
  await sheet.getByRole("button", { name: /^MP3 by chapter/ }).click();
  const zip = await convert(page);
  expect(zip.name).toMatch(/\.zip$/);
  expect(zip.buffer.toString("latin1").split("PK\u0003\u0004")).toHaveLength(1 + 3);
});

test("an audiobook of the shelf is converted from its own sheet", async ({ page }) => {
  const parts = [1, 2].map((part) =>
    recording(`The Pond ${String(part)}.mp3`, { seconds: 4, title: `Part ${String(part)}` }),
  );
  await pick(page, parts);
  const book = shelfOf(page).locator("[data-book]");
  await expect(book).toHaveCount(1);
  await shelfOf(page).getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: "Convert to another format" }).click();
  const sheet = sheetOn(page);
  await sheet.getByRole("button", { name: /^MP3 by chapter/ }).click();
  const { name } = await convert(page);
  expect(name).toMatch(/\.zip$/);
  await expect(sheet.getByText(/^2 parts\. The sound is exactly the same\./)).toBeVisible();
});
