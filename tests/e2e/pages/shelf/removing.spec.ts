// A book is taken off the shelf as a reader does it, with the real engine, the real storage and the real files. Which records go
// and which stay is tested without a browser in app/src/features/library/take-off-shelf.test.ts.
import type { Locator, Page } from "@playwright/test";
import { readRecord } from "@app/samples";
import { openFromMenu } from "../../support/open-from-menu.ts";
import { expect, test } from "../../support/test.ts";
import { noteOn, pick, sample } from "../../support/given-files.ts";
import { waitOutDoubleTap } from "../../support/open-book.ts";
import { touchElsewhere } from "../../support/pass-time.ts";
import { openBook, openShelfWithBook } from "../reader/open-book.ts";
import { idsOn, openShelf } from "./shelf.ts";

const { title: TITLE } = readRecord("alice");
const sheet = (page: Page) => page.locator('[data-screen="sheet.book"]').getByRole("region");
const question = (page: Page) => page.getByRole("alertdialog");
const note = (shelf: Locator) => shelf.locator(".library-removed");

/** Adds one book and waits until its answer has gone. Returns the shelf. */
async function shelfWithAlice(page: Page): Promise<Locator> {
  const shelf = await openShelf(page);
  await pick(page, [sample("alice")]);
  await expect(noteOn(shelf)).toBeVisible();
  await endWaiting(noteOn(shelf));
  return shelf;
}

/** Lets a note go as a touch anywhere else does: nobody has to wait out its seconds. */
async function endWaiting(leaving: Locator): Promise<void> {
  await expect(leaving).toBeVisible();
  await touchElsewhere(leaving.page());
  await expect(leaving).toHaveCount(0);
}

/** Removes the only book of the shelf. */
async function removeBook(page: Page, shelf: Locator): Promise<void> {
  await shelf.getByRole("button", { name: "More" }).click();
  await expect(sheet(page)).toHaveAccessibleName(TITLE);
  await waitOutDoubleTap(page);
  await sheet(page).getByRole("button", { name: "Remove from the library" }).click();
  await expect(question(page)).toHaveAccessibleName("Remove this book?");
  await expect(question(page)).toContainText(TITLE);
  await expect(question(page).getByRole("button", { name: "Cancel" })).toBeFocused();
  await waitOutDoubleTap(page);
  await question(page).getByRole("button", { name: "Remove" }).click();
  await expect(sheet(page)).toHaveCount(0);
}

/** Says what Settings tell about the space, and closes them. */
async function readSpace(page: Page): Promise<string> {
  await waitOutDoubleTap(page);
  await openFromMenu(page, "Settings");
  const section = page.getByRole("region", { name: "Space on this device" });
  await expect(section).toContainText(/\./);
  const text = await section.innerText();
  await page.keyboard.press("Escape");
  return text;
}

test("a removed book comes back with Undo, and when the note has gone its space is free; added again it opens where the reader was", async ({
  page,
}) => {
  const shelf = await shelfWithAlice(page);
  const [id = ""] = await idsOn(shelf);
  await page.evaluate((bookId) => window.shelfPage.read(bookId, 0.42), id);
  await expect(shelf.locator("[data-book]")).toContainText("1%"); // of its real length
  expect(await readSpace(page)).toMatch(/Your books and fonts take up [\d.]+ kB\./);

  await removeBook(page, shelf);
  await expect(note(shelf)).toContainText(`“${TITLE}” is out of your library.`);
  await expect(shelf.locator("[data-book]")).toHaveCount(0);
  await expect(note(shelf).getByRole("button", { name: "Undo" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(shelf.locator("[data-book]")).toBeFocused();
  await expect(note(shelf)).toHaveCount(0);

  await removeBook(page, shelf);
  await endWaiting(note(shelf));
  await expect(shelf).toContainText("No books here yet.");
  await expect.poll(() => readSpace(page)).toContain("No book takes up space here yet.");
  await expect(await openShelf(page)).toContainText("No books here yet.");

  await shelfWithAlice(page);
  await expect(shelf.locator("[data-book]")).toContainText("1%");
});

test("the note goes by itself after a few seconds, with nobody touching anything", async ({
  page,
}) => {
  const shelf = await shelfWithAlice(page);
  await removeBook(page, shelf);
  await expect(note(shelf)).toBeVisible();
  // Five seconds and the fade. A finger was the last thing used, so the focus in the note does not hold it.
  await expect(note(shelf)).toHaveCount(0, { timeout: 9000 });
  await expect(shelf).toContainText("No books here yet.");
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true });

  test("a second quick tap on “Remove” leaves “Undo” there: nothing is taken away by a double tap", async ({
    page,
  }) => {
    const shelf = await shelfWithAlice(page);
    await shelf.getByRole("button", { name: "More" }).click();
    await waitOutDoubleTap(page);
    await sheet(page).getByRole("button", { name: "Remove from the library" }).click();
    await waitOutDoubleTap(page);
    const box = await question(page).getByRole("button", { name: "Remove" }).boundingBox();
    if (box === null) throw new Error("The button “Remove” is not drawn.");
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
    const undo = note(shelf).getByRole("button", { name: "Undo" });
    await expect(undo).toBeVisible();
    await undo.tap();
    await expect(shelf.locator("[data-book]")).toHaveCount(1);
  });
});

test("a touch on the note itself does not take it away", async ({ page }) => {
  const shelf = await shelfWithAlice(page);
  await removeBook(page, shelf);
  await note(shelf).locator("p").dispatchEvent("pointerdown");
  await expect(note(shelf).getByRole("button", { name: "Undo" })).toBeVisible();
  await note(shelf).getByRole("button", { name: "Undo" }).click();
  await expect(shelf.locator("[data-book]")).toHaveCount(1);
});

test("an app that is closed while the note is there leaves the book whole", async ({ page }) => {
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
    await openShelf(page);
    await page.evaluate(() =>
      window.shelfPage.put([
        { id: "a", title: "Уолдън", cover: { width: 60, height: 90, number: 1 } },
      ]),
    );
    await openFromMenu(page, "Настройки");
    const section = page.getByRole("region", { name: "Място на устройството" });
    await expect(section).toContainText("браузърът може да ги изтрие");
    const ask = section.getByRole("button", { name: "Помоли браузъра да ги пази" });
    await ask.click();
    await expect(section).toContainText("Засега браузърът отказа");
    await ask.click();
    await expect(section).toContainText("Браузърът ги пази, дори ако мястото свърши");
    await expect(ask).toHaveCount(0);
  });
});
