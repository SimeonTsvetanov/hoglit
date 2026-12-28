// The ship as a reader meets it: what the first visit tells, a cabin that was built, the way between the cabins, and what is pulled
// out of the sea. Which level opens what, and what comes with which step, is tested beside the code.
import { VOYAGE, VOYAGE_ID } from "@app/core/companion";
import { INTERNAL_ID } from "@app/core/contracts";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { SMALL_PHONE } from "../../support/windows.ts";
import { type Cell, namedAs, openShelf, readFor, shelfOf as shelf } from "./kept-reading.ts";

test.use({ locale: "bg-BG", timezoneId: "Europe/Sofia" });

const ship = (page: Page): Locator => page.locator('[data-screen="companion.room"]');
const panel = (page: Page): Locator => ship(page).locator(".room-panel");
const button = (page: Page, name: RegExp | string): Locator =>
  ship(page).getByRole("button", { name });

/** A reader who once reached a level, and has seen so many cabins open. */
const reached = (level: number, cabins: number): Cell => [
  `${INTERNAL_ID}:${VOYAGE.name}:${VOYAGE_ID}`,
  { id: VOYAGE_ID, version: VOYAGE.version, level, cabins },
];
const READER: readonly Cell[] = [namedAs("Бодли"), readFor(25, 0), readFor(25, 1)];

async function goAboard(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await shelf(page)
    .getByRole("button", { name: /^Бодли/ })
    .click();
}

test("the first visit tells how the boat grows, once", async ({ page }) => {
  await openShelf(page, [...READER, reached(1, 0)]);
  await goAboard(page);
  const title = panel(page).getByRole("heading", { level: 2 });
  await expect(title).toHaveText("Това е лодката на Бодли");
  await button(page, "И после?").click();
  await expect(title).toHaveText("Ти четеш, тя расте");
  await button(page, "И после?").click();
  await expect(panel(page)).toContainText("Осем каюти и наблюдателница");
  await button(page, "Качвам се!").click();
  await expect(button(page, /^Календар/)).toBeVisible();
  await page.reload();
  await expect(button(page, /^Календар/)).toBeVisible();
  await expect(panel(page)).toHaveCount(0);
});

test("a cabin that was built is shown, and its door leads into it", async ({ page }) => {
  await openShelf(page, [...READER, reached(12, 1)]);
  await goAboard(page);
  await expect(panel(page)).toContainText("готово: Камбузът!");
  await button(page, "Да надникнем").click();
  await expect(button(page, /^Казанчето/)).toBeVisible();
  await button(page, /^Казанчето/).click();
  await expect(panel(page)).toContainText("Стигнеш ли целта за деня, сядаме да ядем.");
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  // To the first cabin by one arrow, and back by the other.
  await button(page, "Предишна каюта: Каютата").click();
  await expect(button(page, /^Календар/)).toBeVisible();
  await expect(button(page, /^Казанчето/)).toHaveCount(0);
  await button(page, "Следваща каюта: Камбузът").click();
  await expect(button(page, /^Казанчето/)).toBeVisible();
});

test("the whole ship says what comes next, and when a closed cabin opens", async ({ page }) => {
  await openShelf(page, [...READER, reached(12, 2)], { window: SMALL_PHONE });
  await goAboard(page);
  await button(page, "Виж целия кораб").click();
  await expect(panel(page)).toContainText("Следваща мечта: Библиотеката!");
  await expect(panel(page)).toContainText("Отключва се на ниво 20, а ти си на 12.");
  await button(page, "Библиотеката: отваря на ниво 20").click();
  await expect(panel(page).getByRole("heading", { level: 2 })).toHaveText("Библиотеката");
  // Its words fit on the smallest phone, and nothing can be scrolled away.
  const box = await panel(page).boundingBox();
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(SMALL_PHONE.height);
  await button(page, "Камбузът: влез").click();
  await expect(button(page, /^Казанчето/)).toBeVisible();
});

test("what bites is pulled out, and stands where the reader puts it", async ({ page }) => {
  await openShelf(page, [...READER, reached(1, 1)]);
  await goAboard(page);
  await button(page, "Кълве!").click();
  const caught = ship(page).getByRole("dialog");
  await expect(caught.getByRole("heading")).toBeFocused();
  await expect(caught).toContainText("1 от 6");
  await caught.getByRole("button", { name: "Да му намерим място" }).click();
  await button(page, /Сложи тук$/)
    .first()
    .click();
  await expect(ship(page).getByRole("status")).not.toBeEmpty();
  await page.reload();
  await expect(button(page, /^Календар/)).toBeVisible();
  await expect(button(page, "Кълве!")).toHaveCount(0);
});
