// The sheet "Text": what the reader chooses is seen on the page above it, and the book remembers it.
import type { Locator, Page } from "@playwright/test";
import { readerOf, shelfOf } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import { openBook, openShelfWithBook, turnForward, waitForPage, wordsOn } from "./open-book.ts";

const sheetOf = (page: Page): Locator => page.locator('[data-screen="sheet.text"]');
/** The panel, without the page above it. */
const panelOf = (page: Page): Locator => sheetOf(page).locator("section");

async function openText(page: Page): Promise<Locator> {
  await page.evaluate(() => {
    window.readerPage.openText();
  });
  const sheet = sheetOf(page);
  await expect(sheet.getByRole("heading", { name: "Text" })).toBeFocused();
  await expect(sheet.getByRole("button", { name: "Sepia" })).toBeVisible();
  return sheet;
}

const lookOf = (page: Page) => page.evaluate(() => window.readerPage.pageLook());

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openShelfWithBook(page);
});

test("each choice is seen at once above the sheet, begins with the same sentence, and is there after a restart", async ({
  page,
}) => {
  await openBook(page);
  const words = await turnForward(page, 4);
  const firstWords = words.slice(0, 12);
  const before = await lookOf(page);
  const sheet = await openText(page);
  const top = (await panelOf(page).boundingBox())?.y ?? 0;
  expect(top).toBeGreaterThan(640 / 3);

  await sheet.getByRole("button", { name: "Night" }).click();
  await expect.poll(() => lookOf(page)).toMatchObject({ paper: "rgb(16, 11, 19)" });
  await expect(readerOf(page).locator("[data-page-colour]").first()).toHaveAttribute(
    "data-page-colour",
    "night",
  );
  await sheet.getByRole("button", { name: "Larger letters" }).click();
  await expect(sheet.getByText("Large", { exact: true })).toBeVisible();
  await expect.poll(async () => (await lookOf(page)).size).toBeGreaterThan(before.size);
  await sheet.getByRole("button", { name: "Lines further apart" }).click();
  await sheet.getByRole("button", { name: "Wider margins" }).click();
  await expect.poll(async () => (await lookOf(page)).width).toBeLessThan(before.width);
  // Words are whole until the reader wants them divided.
  const split = sheet.getByRole("group", { name: "Split words at line ends" });
  await expect(split.getByRole("button", { name: "No" })).toHaveAttribute("aria-pressed", "true");
  expect((await lookOf(page)).hyphens).toBe("none");
  await split.getByRole("button", { name: "Yes" }).click();
  await expect.poll(async () => (await lookOf(page)).hyphens).toBe("auto");
  const ownStyle = sheet.getByRole("group", { name: "Use the book's own style" });
  await ownStyle.getByRole("button", { name: "No" }).click();
  await expect(ownStyle.getByRole("button", { name: "No" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect.poll(async () => (await wordsOn(page)).startsWith(firstWords)).toBe(true);

  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  const chosen = await lookOf(page);
  await page.goBack();
  await expect(readerOf(page)).toHaveCount(0);
  await page.reload();
  await shelfOf(page).getByRole("button", { name: "Continue" }).click();
  await waitForPage(page);
  expect(await lookOf(page)).toEqual(chosen);
  expect((await wordsOn(page)).startsWith(firstWords)).toBe(true);
});

test("a chosen font is seen at once with the same words, is fetched alone, and is there after a restart", async ({
  page,
}) => {
  const asked: string[] = [];
  page.on("request", (request) => {
    const [, font] = /assets\/([a-z]+).*\.woff2$/.exec(request.url()) ?? [];
    if (font !== undefined) asked.push(font);
  });
  await openBook(page);
  await expect.poll(async () => (await lookOf(page)).font).toBe('"Source Serif", serif');
  const firstWords = (await turnForward(page, 4)).slice(0, 12);
  const sheet = await openText(page);
  await expect(sheet.getByRole("button", { name: "Source Serif" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const lora = sheet.getByRole("button", { name: "Lora" });
  await lora.click();
  await expect(lora).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(() => lookOf(page))
    .toMatchObject({ font: "Lora, serif", fonts: ["Source Serif", "Lora"] });
  await expect.poll(async () => (await wordsOn(page)).startsWith(firstWords)).toBe(true);
  expect(new Set(asked)).toEqual(new Set(["source", "lora"]));

  await page.goto("/reader/");
  await shelfOf(page).getByRole("button", { name: "Continue" }).click();
  await waitForPage(page);
  await expect.poll(() => lookOf(page)).toMatchObject({ font: "Lora, serif", fonts: ["Lora"] });
  expect((await wordsOn(page)).startsWith(firstWords)).toBe(true);
});

test("a font that cannot come leaves the page as it is, and the sheet says what to do", async ({
  page,
}) => {
  page.removeAllListeners("console"); // the browser writes there that a file did not come
  await openBook(page);
  await expect.poll(async () => (await lookOf(page)).font).toBe('"Source Serif", serif');
  const words = await wordsOn(page);
  const sheet = await openText(page);
  await page.route(/merriweather/, (route) => route.abort());
  await sheet.getByRole("button", { name: "Merriweather" }).click();
  await expect(sheet.getByRole("alert")).toContainText("choose the font again");
  expect(await lookOf(page)).toMatchObject({ font: '"Source Serif", serif' });
  expect(await wordsOn(page)).toBe(words);

  await page.unroute(/merriweather/);
  await sheet.getByRole("button", { name: "Merriweather" }).click();
  await expect.poll(async () => (await lookOf(page)).font).toBe("Merriweather, serif");
  await expect(sheet.getByRole("alert")).toHaveCount(0);
});

test("a tap on the page above closes the sheet, and on the lowest window all of it can be reached", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openBook(page);
  const sheet = await openText(page);
  const last = sheet
    .getByRole("group", { name: "Use the book's own style" })
    .getByRole("button", { name: "No" });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 360, height: 640 });
  await page.mouse.click(180, 60);
  await expect(sheet).toHaveCount(0);
  await expect(readerOf(page)).toBeVisible();
});

test("a choice that cannot be kept is seen all the same, and the sheet says why it will not stay", async ({
  page,
}) => {
  await openBook(page);
  const sheet = await openText(page);
  await page.evaluate(() => {
    window.readerPage.fillDisk();
  });
  await sheet.getByRole("button", { name: "Sepia" }).click();
  await expect.poll(async () => (await lookOf(page)).paper).toBe("rgb(241, 223, 192)");
  await expect(sheet.getByRole("alert")).toContainText("no space left");
});

test("in the evening a reader who has chosen nothing reads on Graphite", async ({ page }) => {
  await openBook(page);
  await page.evaluate(() => (document.documentElement.dataset["look"] = "dusk"));
  await expect.poll(async () => (await lookOf(page)).paper).toBe("rgb(47, 44, 52)");
});

test("the warm light lies over the pages with no word moved, goes with the thumb, and is there after a restart", async ({
  page,
}) => {
  await openBook(page);
  const light = page.locator('[data-screen="full.reader"] .reader-warm-light');
  await expect(light).toHaveCount(0);
  const before = { look: await lookOf(page), words: await wordsOn(page) };
  const sheet = await openText(page);
  const line = sheet.getByRole("slider", { name: "Warm light" });
  const marks = sheet.getByRole("group", { name: "Warm light" });

  await marks.getByRole("button", { name: "Medium" }).click();
  await expect(light).toHaveCSS("opacity", "0.5");
  await expect(light).toHaveCSS("mix-blend-mode", "multiply");
  await expect(line).toHaveValue("50");
  await line.press("ArrowRight");
  await expect(light).toHaveCSS("opacity", "0.51");
  await expect(marks.locator('[aria-pressed="true"]')).toHaveCount(0);
  expect({ look: await lookOf(page), words: await wordsOn(page) }).toEqual(before);
  // Closed before the thumb has rested, and kept all the same.
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await turnForward(page, 1); // a finger goes through the light

  await page.goBack();
  await expect(readerOf(page)).toHaveCount(0);
  await page.reload();
  await shelfOf(page).getByRole("button", { name: "Continue" }).click();
  await waitForPage(page);
  await expect(light).toHaveCSS("opacity", "0.51");
  await openText(page);
  await marks.getByRole("button", { name: "Off" }).click();
  await expect(light).toHaveCount(0);
});
