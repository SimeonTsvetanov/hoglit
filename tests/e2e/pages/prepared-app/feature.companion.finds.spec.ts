// The finds from the sea as a reader meets them: the shell on the boat, the sheet with what came, the collection and the jar in
// the room. Which find comes with which step is tested beside the code.
import { COMPANION_NAME, OPENED_FINDS, OPENED_FINDS_ID } from "@app/core/companion";
import { INTERNAL_ID } from "@app/core/contracts";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { type Cell, openShelf, readFor, shelfOf as shelf } from "./kept-reading.ts";

test.use({ locale: "bg-BG", timezoneId: "Europe/Sofia" });

const shell = (page: Page): Locator =>
  shelf(page).getByRole("button", { name: "Лодката донесе нещо" });
const sheet = (page: Page): Locator => page.locator('[data-screen="sheet.finds"]');
const collection = (page: Page): Locator => page.locator('[data-screen="companion.finds"]');
const room = (page: Page): Locator => page.locator('[data-screen="companion.room"]');

const NAMED: Cell = [
  `${INTERNAL_ID}:${COMPANION_NAME.name}:app`,
  { id: "app", version: COMPANION_NAME.version, name: "Бодли" },
];
/** So many days in a row with a step on each. */
const steps = (count: number): readonly Cell[] => [
  NAMED,
  ...Array.from({ length: count }, (_, daysAgo) => readFor(25, daysAgo)),
];
/** The finds of so many steps were taken out before. */
const opened = (count: number): Cell => [
  `${INTERNAL_ID}:${OPENED_FINDS.name}:${OPENED_FINDS_ID}`,
  { id: OPENED_FINDS_ID, version: OPENED_FINDS.version, count },
];

test("a find waits on the boat until it is tapped, and is then in the collection for good", async ({
  page,
}) => {
  await openShelf(page, [...steps(7), opened(6)]);
  await shell(page).click();
  await expect(sheet(page).getByRole("heading", { level: 1 })).toHaveText("Писмо в бутилка");
  await expect(sheet(page)).toContainText("Рядка находка");
  await expect(sheet(page)).toContainText("Нова в сбирката");

  await sheet(page).getByRole("button", { name: "Всички находки" }).click();
  await expect(collection(page)).toContainText("7 от 42 открити");
  await expect(collection(page)).toContainText("Следващата е след 7 стъпки.");
  await expect(collection(page).getByText("Писмо в бутилка")).toBeVisible();
  // What was not found yet keeps its name for itself.
  await expect(collection(page).getByText("Перла")).toHaveCount(0);

  await page.goBack();
  await expect(shelf(page).getByRole("button", { name: /^Бодли/ })).toBeVisible();
  await expect(shell(page)).toHaveCount(0);
  await page.reload();
  await expect(shelf(page).getByRole("button", { name: /^Бодли/ })).toBeVisible();
  await expect(shell(page)).toHaveCount(0);
});

test("whoever read long before the finds came gets all of them at once", async ({ page }) => {
  await openShelf(page, steps(31));
  await shell(page).click();
  await expect(sheet(page).getByRole("heading", { level: 1 })).toHaveText(
    "Лодката донесе 31 находки",
  );
  await expect(sheet(page).getByText("Пиратски дублон")).toBeVisible();
  // The 31 steps bring 26 common finds of 18 kinds, four rare ones and a treasure.
  await expect(sheet(page).getByRole("listitem")).toHaveCount(23);
  await expect(sheet(page).getByRole("img", { name: "Коркова тапа, 2 пъти" })).toBeVisible();
});

test("the jar in the room says what is in it, and leads to what waits", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openShelf(page, [...steps(3), opened(2)]);
  await shelf(page)
    .getByRole("button", { name: /^Бодли/ })
    .click();
  await room(page)
    .getByRole("button", { name: /^Буркан с находки: Лодката донесе нещо/ })
    .click();
  await expect(room(page).locator(".room-panel")).toContainText(
    "След 27 стъпки идва съкровище от книга.",
  );
  await room(page).getByRole("button", { name: "Виж какво има" }).click();
  await expect(sheet(page).getByRole("heading", { level: 1 })).toHaveText("Перо от чайка");
  await sheet(page).getByRole("button", { name: "Затвори" }).click();
  await expect(room(page).locator(".room-panel")).toContainText("3 от 42 находки");
});

test("no shell lies on the boat before the first step", async ({ page }) => {
  await openShelf(page, [NAMED, readFor(5, 0)]);
  await expect(shelf(page).getByRole("button", { name: /^Бодли/ })).toBeVisible();
  await expect(shell(page)).toHaveCount(0);
});
