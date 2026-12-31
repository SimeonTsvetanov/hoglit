// What a reader does with the planks: wants a book, puts the wishes in order, writes down one of paper, lets the hedgehog choose,
// says how a finished one was, and sets a goal for the year.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { fillShelf, idsOn, openShelf, plankOf } from "./shelf.ts";

const BOOKS = [
  { id: "alice", title: "Alice", addedAt: 3 },
  { id: "magi", title: "Magi", addedAt: 2 },
  { id: "walden", title: "Walden", addedAt: 1 },
];

const sheet = (page: Page, name: string) => page.locator(`[data-screen="sheet.${name}"]`);

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("the ribbon puts a book among the wishes and takes it back, and the reader orders them", async ({
  page,
}) => {
  const shelf = await fillShelf(page, BOOKS);
  const wanted = plankOf(shelf, "Want to read");
  await expect(wanted).toContainText("Tap the ribbon");
  for (const id of ["alice", "magi", "walden"]) {
    const ribbon = shelf.locator(`[data-book="${id}"]`).getByRole("button", { name: "I want to" });
    await ribbon.press("Enter");
    await expect(wanted.locator(`[data-book="${id}"]`)).toBeVisible();
  }
  expect(await idsOn(wanted)).toEqual(["alice", "magi", "walden"]);

  await wanted.getByRole("button", { name: "Put your wishes in order" }).press("Enter");
  await sheet(page, "wishes").getByRole("button", { name: "Move “Walden” up" }).press("Enter");
  await expect.poll(() => idsOn(wanted)).toEqual(["alice", "walden", "magi"]);
  await page.keyboard.press("Escape");
  await wanted
    .locator('[data-book="alice"]')
    .getByRole("button", { name: "I want to" })
    .press("Enter");
  await expect(plankOf(shelf, "New").locator('[data-book="alice"]')).toBeVisible();

  const nextDay = await openShelf(page);
  await expect(plankOf(nextDay, "Want to read").locator("[data-book]")).toHaveCount(2);
  expect(await idsOn(plankOf(nextDay, "Want to read"))).toEqual(["walden", "magi"]);
});

test("a book of paper has a title only, is finished by hand and can be removed", async ({
  page,
}) => {
  const shelf = await fillShelf(page, BOOKS);
  await shelf.getByRole("button", { name: "Paper book" }).press("Enter");
  await sheet(page, "wishes").getByRole("textbox", { name: "Paper book" }).fill("Under the Yoke");
  await page.keyboard.press("Enter");
  await expect(sheet(page, "wishes").getByRole("listitem")).toContainText("Under the Yoke");
  await page.keyboard.press("Escape");

  const wanted = plankOf(shelf, "Want to read");
  await wanted.getByRole("button", { name: "Under the Yoke" }).press("Enter");
  const book = sheet(page, "book");
  await expect(book).toContainText("you say how far you are");
  await expect(book.getByRole("button", { name: "Read", exact: true })).toHaveCount(0);
  await book.getByRole("button", { name: "Finished", exact: true }).press("Enter");
  await expect(sheet(page, "finished-book")).toBeVisible();
  await page.keyboard.press("Escape");
  await book.getByRole("button", { name: "Remove from the library" }).press("Enter");
  await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).press("Enter");
  await expect(shelf.getByRole("status").filter({ hasText: "Undo" })).toContainText(
    "Under the Yoke",
  );
  await expect(plankOf(shelf, "Finished")).toHaveCount(0);
});

test("the hedgehog chooses a book that suits the time, and another one when asked", async ({
  page,
}) => {
  const shelf = await fillShelf(page, BOOKS);
  await shelf.getByRole("button", { name: "What shall I read now?" }).press("Enter");
  const pick = sheet(page, "pick-book");
  const caught = pick.getByRole("heading", { level: 3 });
  await expect(caught).toBeVisible();
  const first = await caught.innerText();
  await pick.getByRole("button", { name: "Cast the line again" }).press("Enter");
  await expect(caught).not.toHaveText(first);
  await expect(pick.getByRole("button", { name: "I will start it" })).toBeVisible();
});

test("whoever comes back from the end of a book is asked how it was, and the answer stays", async ({
  page,
}) => {
  const place = { progress: 0.9, movedAt: 1 };
  const shelf = await fillShelf(page, [{ id: "emma", title: "Emma", place }, ...BOOKS]);
  // The reading screen lies over the shelf while the book ends.
  await shelf.getByRole("button", { name: "Menu" }).press("Enter");
  await page.evaluate(() => {
    window.shelfPage.finish("emma");
  });
  await expect(plankOf(shelf, "Finished").locator('[data-book="emma"]')).toBeAttached();
  await expect(sheet(page, "finished-book")).toHaveCount(0);
  await page.goBack();
  const question = sheet(page, "finished-book");
  await expect(question).toBeVisible();
  await question.getByRole("radio", { name: "4 paws" }).check();
  await question.getByRole("textbox").fill("I laughed on the tram.");
  await question.getByRole("button", { name: "Done" }).press("Enter");
  await expect(question).toHaveCount(0);

  const nextDay = await openShelf(page);
  await expect(plankOf(nextDay, "Finished")).toBeVisible();
  // What the reader wants to read stands below everything else.
  const names = nextDay.locator(".library-plank h2");
  await expect(names.last()).toHaveText("Want to read");
  await expect(question).toHaveCount(0);
  await nextDay.locator('[data-book="emma"]').getByRole("button", { name: "More" }).press("Enter");
  await expect(sheet(page, "book").getByRole("img", { name: "4 paws" })).toBeVisible();
  await expect(sheet(page, "book")).toContainText("I laughed on the tram.");
});

test("a goal for the year counts what is finished", async ({ page }) => {
  const shelf = await fillShelf(page, BOOKS);
  await page.evaluate(() => {
    window.shelfPage.finish("alice");
  });
  const finished = plankOf(shelf, "Finished");
  await finished.getByRole("button", { name: "Set a goal for" }).press("Enter");
  await sheet(page, "year-goal").getByRole("button", { name: "One less" }).press("Enter");
  await sheet(page, "year-goal").getByRole("button", { name: "This is my goal" }).press("Enter");
  await expect(finished.getByRole("button", { name: "1 of 11 books in" })).toBeVisible();
});
