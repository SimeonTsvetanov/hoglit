// The fonts of the reader in the sheet "Text": added, chosen, taken away and brought back, and the place in the book stays.
import type { Locator, Page } from "@playwright/test";
import type { FileToPick } from "../../support/given-files.ts";
import { madeFont } from "../../support/made-font.ts";
import { touchElsewhere } from "../../support/pass-time.ts";
import { expect, test } from "../../support/test.ts";
import { expectPlaceOf, openBook, openShelfWithBook, turnForward } from "./open-book.ts";

const REGULAR = madeFont("boxes.ttf", { family: "Boxes" });
const BOLD = madeFont("boxes-bold.ttf", { family: "Boxes", weight: 700 });
const NO_FONT: FileToPick = {
  name: "letter.ttf",
  mimeType: "",
  buffer: Buffer.from("Dear reader"),
};
/** It begins as a font, and then the file ends. */
const BROKEN: FileToPick = {
  ...REGULAR,
  name: "half.ttf",
  buffer: REGULAR.buffer.subarray(0, 900),
};

const fontOf = (page: Page): Promise<string> =>
  page.evaluate(() => window.readerPage.pageLook().font);

async function openText(page: Page): Promise<Locator> {
  await page.evaluate(() => {
    window.readerPage.openText();
  });
  return page.locator('[data-screen="sheet.text"]');
}

async function addFonts(page: Page, files: readonly FileToPick[]): Promise<void> {
  const opened = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: /^(Add a font|Добави шрифт)$/ }).click();
  await (await opened).setFiles([...files]);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openShelfWithBook(page);
  await openBook(page);
});

test("a font is added with its styles, is on the page at once, and what is no font is refused by name", async ({
  page,
}) => {
  const words = await turnForward(page, 4);
  const sheet = await openText(page);
  await addFonts(page, [REGULAR, NO_FONT, BOLD, BROKEN]);
  const boxes = sheet.getByRole("button", { name: "Boxes", exact: true });
  await expect(boxes).toHaveAttribute("aria-pressed", "true");
  await expect(boxes).toHaveCount(1);
  await expect(sheet.getByRole("alert")).toContainText("“letter.ttf” and “half.ttf”");
  await expect(sheet.getByRole("alert")).toBeInViewport({ ratio: 0.9 });
  await expect.poll(() => fontOf(page)).toMatch(/^own-\w+-2, serif$/);
  await expectPlaceOf(page, words);

  // The same file again joins its own font.
  await addFonts(page, [BOLD]);
  await expect(sheet.getByRole("alert")).toHaveCount(0);
  await expect(boxes).toHaveCount(1);
});

test("a font that is taken away leaves the page to the usual one, and Undo brings it back", async ({
  page,
}) => {
  const words = await turnForward(page, 4);
  const sheet = await openText(page);
  await addFonts(page, [REGULAR]);
  await expect.poll(() => fontOf(page)).toMatch(/^own-/);
  const boxes = sheet.getByRole("button", { name: "Boxes", exact: true });
  const takeAway = sheet.getByRole("button", { name: "Take “Boxes” away" });

  await takeAway.press("Enter");
  await expect(boxes).toHaveCount(0);
  await expect.poll(() => fontOf(page)).toBe('"Source Serif", serif');
  await expectPlaceOf(page, words);
  await expect(sheet.getByRole("button", { name: "Undo" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(boxes).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => fontOf(page)).toMatch(/^own-/);

  await takeAway.click();
  await expect(sheet.locator(".reader-font-gone")).toBeVisible();
  await touchElsewhere(page);
  await expect(sheet.getByRole("button", { name: "Undo" })).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.readerPage.countFonts())).toBe(0);
});

test.describe("in Bulgarian", () => {
  test.use({ locale: "bg" });
  test("a font without Cyrillic letters says so, and one with them does not", async ({ page }) => {
    const sheet = await openText(page);
    await addFonts(page, [REGULAR]);
    const note = sheet.getByText("В „Boxes“ няма букви на кирилица.");
    await expect(note).toBeVisible();
    await addFonts(page, [madeFont("k.ttf", { family: "Кутийки", hasCyrillic: true })]);
    await expect(sheet.getByRole("button", { name: "Кутийки", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(note).toHaveCount(0);
  });
});
