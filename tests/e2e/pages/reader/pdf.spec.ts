// What a PDF with letters can do beside being shown: it is read aloud, and what is found in it says its page.
import { makePdf } from "@app/samples";
import {
  closeSheets,
  readerOf,
  shelfOf,
  tapAt,
  waitUntilTapsCount,
} from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import { BOOK_FILE } from "./book-file.ts";

/** The second page has no letters, as a drawing has none. */
const FILE = makePdf({
  title: "The lighthouse",
  language: "en",
  pages: [["The sea was calm."], [], ["Then a ship came."], ["It was long."]],
});

test.use({ viewport: { width: 420, height: 800 } }); // one page at a time

test.beforeEach(async ({ page }) => {
  await page.route(BOOK_FILE, (route) => route.fulfill({ body: Buffer.from(FILE) }));
  await page.goto("/reader/");
  await shelfOf(page).getByRole("button", { name: "The lighthouse" }).click();
  await waitUntilTapsCount(page);
  await expect(readerOf(page)).toContainText("Page 1 of 4");
  await tapAt(page, 0.5);
  await readerOf(page).getByRole("button", { name: "More", exact: true }).click();
});

test("a voice reads it aloud, and the pages follow over one without letters", async ({ page }) => {
  await page.getByRole("button", { name: /^Read aloud/ }).click();
  const saying = () => page.evaluate(() => window.readerPage.voice.saying());
  const finish = () =>
    page.evaluate(() => {
      window.readerPage.voice.finish();
    });
  await expect.poll(saying).toBe("The sea was calm.");
  await page.evaluate(() => {
    window.readerPage.voice.setPace(5000);
  });
  await finish();
  await expect.poll(saying).toBe("Then a ship came.");
  await expect(readerOf(page)).toContainText("Page 3 of 4");
  await expect(readerOf(page).getByAltText("3 / 4", { exact: true })).toBeInViewport();
  await finish();
  await expect.poll(saying).toBe("It was long.");
  await expect(readerOf(page)).toContainText("Page 4 of 4");
});

test("a place that was found says its page, without a chapter that the file does not have", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Search in the book" }).click();
  const sheet = page.locator('[data-screen="sheet.search"]');
  await sheet.getByRole("textbox").fill("ship");
  await expect(sheet.getByRole("listitem")).toHaveText(["Then a ship came.Page 3"]);
  await expect(sheet.getByRole("heading", { level: 2, name: /chapter/ })).toHaveCount(0);
  await sheet.getByRole("listitem").getByRole("button").click();
  await expect(readerOf(page)).toContainText("Page 3 of 4");
});

test("the line below names both pages of a wide window", async ({ page }) => {
  await closeSheets(page);
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.keyboard.press("ArrowRight");
  await expect(readerOf(page)).toContainText("Pages 2–3 of 4");
});
