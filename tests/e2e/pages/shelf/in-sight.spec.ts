// Nothing that the reader looks for stands behind the answers at the lower edge: neither the book that "Show" leads to, nor what
// the Tab key reaches. And the way to everything else stands at the top in every window.
import type { WindowShape } from "@app/platform/window";
import type { Locator } from "@playwright/test";
import { SOUND_BOOKS } from "@app/samples";
import { setTextSize, SMALLEST_WINDOW } from "../../matrix/open-screen.ts";
import { expect, test } from "../../support/test.ts";
import { PHONE, setWindow } from "../../support/windows.ts";
import { answersOn, letter, noteOn, pick, sample } from "../../support/given-files.ts";
import { type BookToPut, fillShelf, openShelf, showAll } from "./shelf.ts";

const LONG_TITLE =
  "The Life and Strange Surprizing Adventures of Robinson Crusoe, of York, Mariner";
/** Enough for several windows. They count as added after every sample, so they stand above them. */
const MANY_BOOKS: readonly BookToPut[] = Array.from({ length: 24 }, (_, number) => ({
  id: `m${String(number)}`,
  title: LONG_TITLE,
  addedAt: Date.UTC(2100, 0, number + 1),
}));
const REFUSED = ["one.txt", "two.txt", "three.txt", "four.txt"].map((name) => letter(name));

/** Says whether a press would reach something at its upper edge, in its middle and, unless told otherwise, at its lower edge. */
const isInSight = (thing: Locator, lowest = 1): Promise<boolean> =>
  thing.evaluate((element, last) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return [0, 0.5, last].every((part) =>
      element.contains(document.elementFromPoint(left + width / 2, top + 2 + part * (height - 4))),
    );
  }, lowest);

test("Show leads to a book with its state, however many answers there were", async ({ page }) => {
  await setWindow(page, SMALLEST_WINDOW.shape);
  const shelf = await fillShelf(page, MANY_BOOKS);
  const known = SOUND_BOOKS.map(sample);
  await pick(page, known);
  await expect(noteOn(shelf)).toBeVisible();
  await showAll(shelf, "New"); // they stand behind the twelfth of their row
  const alice = shelf.locator("li[data-book]", { hasText: "Alice's Adventures" });
  await page.evaluate(
    (id) => window.shelfPage.read(id, 0.42),
    (await alice.getAttribute("data-book")) ?? "",
  );
  const begun = shelf.locator("section[data-book]", { hasText: "Alice's Adventures" });
  await expect(begun).toBeVisible();
  // Another book is read after it, so it stands on the plank of the started ones.
  await page.evaluate(() => window.shelfPage.read("m0", 0.1));
  await expect(alice).toContainText("1%"); // its text was counted when it was added

  await pick(page, [...known, ...REFUSED]);
  await expect(answersOn(shelf)).toHaveCount(known.length + REFUSED.length);
  const answer = answersOn(shelf).filter({ hasText: "Alice's Adventures" });
  await answer.getByRole("button", { name: "Show" }).click();
  await expect(alice).toBeFocused();
  expect(await isInSight(alice)).toBe(true);
  await expect(answersOn(shelf)).toHaveCount(0);

  // A book behind the last one of its row has no place to go to: its sheet opens.
  await showAll(shelf, "New"); // a second time: the row is a row again
  await pick(page, known);
  const behind = answersOn(shelf).filter({ hasNotText: "Alice's Adventures" }).first();
  await behind.getByRole("button", { name: "Show" }).click();
  await expect(page.locator('[data-screen="sheet.book"]')).toBeVisible();
});

test("whatever the Tab key reaches stands in sight, and above the answers", async ({ page }) => {
  await setWindow(page, PHONE);
  await page.emulateMedia({ reducedMotion: "reduce" }); // the first books come up for a moment when the shelf opens
  const shelf = await fillShelf(page, MANY_BOOKS);
  await showAll(shelf, "New");
  await expect(shelf.locator("[data-book]")).toHaveCount(MANY_BOOKS.length);
  const stops = shelf.locator("[data-book]").locator("button");
  const expectAllInSight = async (): Promise<void> => {
    for (const [place, stop] of (await stops.all()).entries()) {
      // Another module may have a button above the books, so the way begins at the first of them.
      await (place === 0 ? stop.focus() : page.keyboard.press("Tab"));
      await expect(stop).toBeFocused();
      expect(await isInSight(stop)).toBe(true);
    }
  };
  await expectAllInSight();
  await pick(page, REFUSED);
  await expect(answersOn(shelf)).toHaveCount(REFUSED.length);
  await expectAllInSight();
});

const lying = ({ width, height, ...rest }: WindowShape): WindowShape => ({
  ...rest,
  width: height,
  height: width,
});

/** The least room for the answers: a small window, a lying phone, and letters twice as large. */
const NARROW: readonly (readonly [string, WindowShape, number])[] = [
  ["the smallest phone", SMALLEST_WINDOW.shape, 100],
  ["a lying phone", lying(PHONE), 100],
  ["a phone with the largest letters", PHONE, 200],
  ["a lying phone with the largest letters", lying(PHONE), 200],
];

for (const [name, shape, textSize] of NARROW) {
  test(`the menu is in sight on ${name}, and so is what became of a file`, async ({ page }) => {
    await setWindow(page, shape);
    const shelf = await fillShelf(page, MANY_BOOKS);
    await setTextSize(page, textSize);
    expect(await isInSight(shelf.getByRole("button", { name: "Menu" }))).toBe(true);
    await pick(page, REFUSED);
    await expect(answersOn(shelf)).toHaveCount(REFUSED.length);
    // Its last line may wait below: the answers scroll.
    expect(await isInSight(answersOn(shelf).getByText("cannot open").first(), 0.5)).toBe(true);
  });
}

test("the menu and the empty book can be pressed in the lowest window with the largest letters", async ({
  page,
}) => {
  await setWindow(page, lying(SMALLEST_WINDOW.shape));
  const shelf = await openShelf(page);
  await setTextSize(page, 200);
  expect(await isInSight(shelf.getByRole("button", { name: "Menu" }))).toBe(true);
  const plus = shelf.getByRole("button", { name: "Add book" }).locator("svg");
  await plus.scrollIntoViewIfNeeded();
  expect(
    await plus.evaluate((sign) => {
      const { left, top, width, height } = sign.getBoundingClientRect();
      const hit = document.elementFromPoint(left + width / 2, top + height / 2);
      return hit?.closest("button")?.contains(sign);
    }),
  ).toBe(true);
});

test("Close stays in sight beside many answers", async ({ page }) => {
  await setWindow(page, SMALLEST_WINDOW.shape);
  const shelf = await openShelf(page);
  await pick(page, REFUSED);
  await expect(answersOn(shelf)).toHaveCount(REFUSED.length);
  expect(await isInSight(shelf.getByRole("button", { name: "Close" }))).toBe(true);
});
