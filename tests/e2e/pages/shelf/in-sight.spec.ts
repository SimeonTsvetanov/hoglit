// Nothing that the reader looks for stands behind the buttons and the answers at the lower edge: neither the book that "Show"
// leads to, nor what the Tab key reaches, nor "Add" itself.
import type { WindowShape } from "@app/platform/window";
import type { Locator } from "@playwright/test";
import { SOUND_BOOKS } from "@app/samples";
import { setTextSize, SMALLEST_WINDOW } from "../../matrix/open-screen.ts";
import { expect, test } from "../../support/test.ts";
import { PHONE, setWindow } from "../../support/windows.ts";
import { answersOn, letter, pick, sample } from "./given-files.ts";
import { type BookToPut, fillShelf, openShelf } from "./shelf.ts";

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
  await expect(answersOn(shelf)).toHaveCount(known.length);
  // A tap on a cover does nothing yet, so it must not look as if something had been chosen.
  const alice = shelf.locator("li[data-book]", { hasText: "Alice's Adventures" });
  await alice.click();
  await expect(alice).not.toBeFocused();
  await page.evaluate(
    (id) => window.shelfPage.read(id, 0.42),
    (await alice.getAttribute("data-book")) ?? "",
  );
  const begun = shelf.locator("section[data-book]", { hasText: "Alice's Adventures" });
  await expect(begun).toBeVisible();
  // Another book is read after it, so it stands far down in the grid.
  await page.evaluate(() => window.shelfPage.read("m0", 0.1));
  await expect(alice).toContainText("1%"); // its text was counted when it was added

  await pick(page, [...known, ...REFUSED]);
  await expect(answersOn(shelf)).toHaveCount(known.length + REFUSED.length);
  const answer = answersOn(shelf).filter({ hasText: "alice.epub" });
  await answer.getByRole("button", { name: "Show" }).click();
  await expect(alice).toBeFocused();
  expect(await isInSight(alice)).toBe(true);
  await expect(answersOn(shelf)).toHaveCount(0);
});

test("whatever the Tab key reaches stands above the buttons, and above the answers", async ({
  page,
}) => {
  await setWindow(page, PHONE);
  const shelf = await fillShelf(page, MANY_BOOKS);
  const titles = shelf.getByText("Whole title");
  const expectAllInSight = async (): Promise<void> => {
    await shelf.locator("h1").focus();
    for (const title of await titles.all()) {
      await page.keyboard.press("Tab");
      await expect(title).toBeFocused();
      expect(await isInSight(title)).toBe(true);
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
  test(`Add is in sight on ${name}, and so is what became of a file`, async ({ page }) => {
    await setWindow(page, shape);
    const shelf = await fillShelf(page, MANY_BOOKS);
    await setTextSize(page, textSize);
    const add = shelf.getByRole("button", { name: "Add" });
    expect(await isInSight(add)).toBe(true);
    await pick(page, REFUSED);
    await expect(answersOn(shelf)).toHaveCount(REFUSED.length);
    expect(await isInSight(add)).toBe(true);
    // Its last line may wait below: the answers scroll.
    expect(await isInSight(answersOn(shelf).getByText("cannot open").first(), 0.5)).toBe(true);
  });
}

test("Add is in sight in the lowest window with the largest letters", async ({ page }) => {
  await setWindow(page, lying(SMALLEST_WINDOW.shape));
  const shelf = await openShelf(page);
  await setTextSize(page, 200);
  expect(await isInSight(shelf.getByRole("button", { name: "Add" }))).toBe(true);
});

test("Close stays in sight beside many answers", async ({ page }) => {
  await setWindow(page, SMALLEST_WINDOW.shape);
  const shelf = await openShelf(page);
  await pick(page, REFUSED);
  await expect(answersOn(shelf)).toHaveCount(REFUSED.length);
  for (const name of ["Close", "Add", "Settings"]) {
    expect(await isInSight(shelf.getByRole("button", { name }))).toBe(true);
  }
});
