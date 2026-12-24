// A book is taken off the shelf as a reader does it, with the real engine, the real storage and the real files. Which records go
// and which stay is tested without a browser in app/src/features/library/take-off-shelf.test.ts.
import type { Locator, Page } from "@playwright/test";
import { readRecord } from "@app/samples";
import { expect, test } from "../../support/test.ts";
import { answersOn, pick, sample } from "../../support/given-files.ts";
import { waitOutDoubleTap } from "../../support/open-book.ts";
import { openBook, openShelfWithBook } from "../reader/open-book.ts";
import { idsOn, openShelf } from "./shelf.ts";

const { title: TITLE } = readRecord("alice");
const question = (page: Page) => page.getByRole("alertdialog");
const note = (shelf: Locator) => shelf.locator(".library-removed");

/** Adds one book and waits until its answer has gone. Returns the shelf. */
async function shelfWithAlice(page: Page): Promise<Locator> {
  const shelf = await openShelf(page);
  await pick(page, [sample("alice")]);
  await expect(answersOn(shelf)).toHaveCount(1);
  await endWaiting(shelf.locator(".library-import--leaves"));
  return shelf;
}

/** Lets the seconds of a note be over. */
async function endWaiting(leaving: Locator): Promise<void> {
  await leaving.evaluate((element) => {
    for (const animation of element.getAnimations()) animation.finish();
  });
  await expect(leaving).toHaveCount(0);
}

/** Removes the only book of the shelf. */
async function removeBook(page: Page, shelf: Locator): Promise<void> {
  await shelf.getByRole("button", { name: "More" }).click();
  await expect(question(page)).toHaveAccessibleName(TITLE);
  await waitOutDoubleTap(page);
  await question(page).getByRole("button", { name: "Remove from the shelf" }).click();
}

/** Says what Settings tell about the space, and closes them. */
async function readSpace(page: Page, shelf: Locator): Promise<string> {
  await waitOutDoubleTap(page);
  await shelf.getByRole("button", { name: "Settings" }).click();
  const section = page.getByRole("region", { name: "Space on this device" });
  await expect(section).toContainText(/\./);
  const text = await section.innerText();
  await page.keyboard.press("Escape");
  return text;
}

test("a removed book comes back with Undo, and after six seconds its space is free; added again it opens where the reader was", async ({
  page,
}) => {
  const shelf = await shelfWithAlice(page);
  const [id = ""] = await idsOn(shelf);
  await page.evaluate((bookId) => window.shelfPage.read(bookId, 0.42), id);
  await expect(shelf.locator("[data-book]")).toContainText("1%"); // of its real length
  expect(await readSpace(page, shelf)).toMatch(/Your books take up [\d.]+ kB\./);

  await removeBook(page, shelf);
  await expect(note(shelf)).toContainText(`“${TITLE}” is off the shelf.`);
  await expect(shelf.locator("[data-book]")).toHaveCount(0);
  await expect(note(shelf).getByRole("button", { name: "Undo" })).toBeFocused();
  await expect(note(shelf)).toHaveCSS("animation-duration", "6s");
  await page.keyboard.press("Enter");
  await expect(shelf.locator("[data-book]")).toBeFocused();
  await expect(note(shelf)).toHaveCount(0);

  await removeBook(page, shelf);
  await endWaiting(note(shelf));
  await expect(shelf).toContainText("No books here yet.");
  await expect.poll(() => readSpace(page, shelf)).toContain("No book takes up space here yet.");
  await expect(await openShelf(page)).toContainText("No books here yet.");

  await shelfWithAlice(page);
  await expect(shelf.locator("[data-book]")).toContainText("1%");
});

test("an app that is closed within the six seconds leaves the book whole", async ({ page }) => {
  const shelf = await shelfWithAlice(page);
  await removeBook(page, shelf);
  await expect(note(shelf)).toBeVisible();
  await expect((await openShelf(page)).locator("[data-book]")).toHaveCount(1);
});

test("a book that is open in another window stays, and the reader hears why", async ({ page }) => {
  const other = await page.context().newPage();
  await openShelfWithBook(other);
  await openBook(other);
  const shelf = await openShelf(page);
  await removeBook(page, shelf);
  await expect(note(shelf)).toContainText("This book is open in another window");
  await expect(shelf.locator("[data-book]")).toHaveCount(1);
  await waitOutDoubleTap(page);
  await note(shelf).getByRole("button", { name: "Close" }).click();
  await expect(note(shelf)).toHaveCount(0);
});

test.describe("a reader whose phone speaks Bulgarian", () => {
  test.use({ locale: "bg" });

  test("hears whether the browser has promised to keep the books, and can ask it", async ({
    page,
  }) => {
    // The first answer is no, as in a tab, the second yes.
    await page.addInitScript(() => {
      const answers = [false, true];
      navigator.storage.persisted = () => Promise.resolve(false);
      navigator.storage.persist = () => Promise.resolve(answers.shift() ?? true);
    });
    const shelf = await openShelf(page);
    await page.evaluate(() =>
      window.shelfPage.put([
        { id: "a", title: "Уолдън", cover: { width: 60, height: 90, number: 1 } },
      ]),
    );
    await shelf.getByRole("button", { name: "Настройки" }).click();
    const section = page.getByRole("region", { name: "Място на устройството" });
    await expect(section).toContainText("Браузърът не е обещал да ги пази");
    await expect(section).toContainText("Помага да инсталираш приложението");
    const ask = section.getByRole("button", { name: "Помоли браузъра да ги пази" });
    await ask.click();
    await expect(section).toContainText("Браузърът не обеща.");
    await ask.click();
    await expect(section).toContainText("Браузърът обеща да не ги трие сам");
    await expect(ask).toHaveCount(0);
  });
});
