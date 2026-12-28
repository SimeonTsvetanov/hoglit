// Finding a book on the shelf: the field, what it finds, and the way back.
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { type BookToPut, fillShelf, idsOn, openShelf } from "./shelf.ts";

const fieldOn = (shelf: Locator) =>
  shelf.getByRole("textbox", { name: /^(Find a book|Намери книга)$/ });

const some = (count: number): readonly BookToPut[] =>
  Array.from({ length: count }, (_, number) => ({
    id: `book-${String(number)}`,
    title: `Book ${String(number)}`,
    addedAt: number,
  }));

const WALDEN: BookToPut = {
  id: "walden",
  title: "Уолдън",
  authors: ["Хенри Дейвид Торо"],
  addedAt: 1_000,
  place: { progress: 0.5, movedAt: 1 },
};

/** Goes back as the button of the phone does. */
const goBack = (page: Page) => page.goBack();

test("a book is found by a part of its author, in both alphabets; Back empties the field first, and then leaves no dead step", async ({
  page,
}) => {
  const shelf = await fillShelf(page, [...some(9), WALDEN]);
  const field = fieldOn(shelf);
  // The book that is being read comes first, then the field, then the others.
  const topOf = async (part: Locator) => (await part.boundingBox())?.y ?? Number.NaN;
  expect(await topOf(field)).toBeGreaterThan(await topOf(shelf.locator('[data-book="walden"]')));
  expect(await topOf(field)).toBeLessThan(await topOf(shelf.locator('[data-book="book-8"]')));
  await field.fill("торо");
  await expect(shelf.locator("[data-book]")).toHaveCount(1);
  expect(await idsOn(shelf)).toEqual(["walden"]);
  await expect(shelf.getByRole("status").filter({ hasText: /./ })).toHaveText("1 book");

  await field.fill("no such book");
  await expect(shelf.getByRole("status").filter({ hasText: /./ })).toContainText(
    "No book on your shelf fits “no such book”.",
  );
  await goBack(page);
  await expect(field).toHaveValue("");
  await expect(shelf.locator("[data-book]")).toHaveCount(10);

  // Emptied by hand: the step is gone, so what was open before is one Back away.
  const lengthOf = () => page.evaluate(() => (history.state as { step?: number }).step ?? 0);
  await field.fill("book");
  await expect.poll(lengthOf).toBe(1);
  await shelf.getByRole("button", { name: "Clear" }).click();
  await expect(field).toBeFocused();
  await expect.poll(lengthOf).toBe(0);
  await expect(shelf.locator("[data-book]")).toHaveCount(10);
});

test("a shelf that one sees whole has no field", async ({ page }) => {
  const shelf = await fillShelf(page, some(7));
  await expect(fieldOn(shelf)).toHaveCount(0);
});

test("500 books answer within 200 ms", async ({ page }) => {
  await openShelf(page);
  await page.evaluate((all) => window.shelfPage.put(all), some(500));
  const shelf = await openShelf(page);
  await expect(shelf.locator("[data-book]")).toHaveCount(500);
  const spent = await fieldOn(shelf).evaluate(async (field: HTMLInputElement) => {
    const begun = performance.now();
    // As the browser writes a typed letter: React watches the property of the element itself.
    Reflect.set(HTMLInputElement.prototype, "value", "book 49", field);
    field.dispatchEvent(new Event("input", { bubbles: true }));
    // Fifteen fit: 49, 149, 249, 349, 449 and 490 to 499.
    while (document.querySelectorAll("[data-book]").length !== 15) {
      await new Promise(requestAnimationFrame);
    }
    return performance.now() - begun;
  });
  expect(spent).toBeLessThan(200);
});
