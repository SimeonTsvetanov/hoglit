// The gifts of the levels as a reader meets them: the note on the shelf, the box, and the room that they arrange. Which level
// gives what, and which things change places, is tested beside the code.
import { COMPANION_NAME, type GiftCode, giftsUpTo, ROOM_THING } from "@app/core/companion";
import { INTERNAL_ID } from "@app/core/contracts";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { SMALL_PHONE } from "../../support/windows.ts";
import { type Cell, openShelf, readFor, shelfOf as shelf } from "./kept-reading.ts";

test.use({ locale: "bg-BG", timezoneId: "Europe/Sofia" });

const room = (page: Page): Locator => page.locator('[data-screen="companion.room"]');
const panel = (page: Page): Locator => room(page).locator(".room-panel");
const button = (page: Page, name: RegExp | string): Locator =>
  room(page).getByRole("button", { name });
const chest = (page: Page): Locator => room(page).getByRole("list", { name: "Сандък" });

const NAMED: Cell = [
  `${INTERNAL_ID}:${COMPANION_NAME.name}:app`,
  { id: "app", version: COMPANION_NAME.version, name: "Бодли" },
];
/** Two days with a book: more than one gift, and the first are the picture with a boat and the mug. */
const TWO_DAYS: readonly Cell[] = [NAMED, readFor(25, 0), readFor(25, 1)];

/** A gift that was unwrapped before, and where it is. */
const kept = (code: string, place?: string): Cell => [
  `${INTERNAL_ID}:${ROOM_THING.name}:${code}`,
  { id: code, version: ROOM_THING.version, ...(place !== undefined && { place }) },
];
const PLACES: Readonly<Partial<Record<GiftCode, string>>> = {
  "boat-picture": "right-wall-1",
  mug: "desk",
  tulip: "sill",
};
/** Nothing waits any more. */
const ALL_KEPT: readonly Cell[] = giftsUpTo(20).map((code) => kept(code, PLACES[code]));

async function enterRoom(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await shelf(page)
    .getByRole("button", { name: /^Бодли/ })
    .click();
  await expect(button(page, /^Календар/)).toBeVisible();
}

test("a gift that waits is told on the shelf, unwrapped in the room, and stays where it was put", async ({
  page,
}) => {
  await openShelf(page, TWO_DAYS);
  await expect(shelf(page).getByRole("button", { name: /^Бодли/ })).toContainText(
    "Подарък те чака",
  );
  await enterRoom(page);
  await button(page, /^Кутия с панделка: Подарък за ниво 2$/).click();
  await button(page, "Отвори го").click();
  await expect(panel(page).getByRole("heading", { level: 2 })).toHaveText("Картина с лодка");
  await expect(panel(page)).toContainText("Подаръкът ти за ниво 2.");
  // Only what a picture can hang on or lean against waits for it: not the ceiling.
  await expect(button(page, /^Под тавана/)).toHaveCount(0);
  await button(page, /^Стената с прозореца, място 1: свободно\. Сложи тук$/).click();
  await expect(room(page).getByRole("status")).toContainText("Картина с лодка");
  await expect(panel(page).getByRole("heading", { level: 2 })).toHaveText("Подреди стаята");

  await button(page, "Отвори следващия подарък").click();
  await expect(panel(page).getByRole("heading", { level: 2 })).toHaveText("Червена чаша");
  await button(page, "Прибери в сандъка").click();
  await expect(chest(page).getByRole("button")).toHaveCount(1);

  await page.reload();
  await expect(button(page, /^Картина с лодка\. Стената с прозореца, място 1$/)).toBeVisible();
  await expect(button(page, /^Червена чаша/)).toHaveCount(0);
});

test("two things change places, by keyboard too, and the focus stays in the room", async ({
  page,
}) => {
  await openShelf(page, [...TWO_DAYS, ...ALL_KEPT]);
  await expect(shelf(page).getByRole("button", { name: /^Бодли/ })).not.toContainText("Подарък");
  await enterRoom(page);
  await button(page, /^Червена чаша\. Бюро$/).press("Enter");
  const title = panel(page).getByRole("heading", { level: 2 });
  await expect(title).toHaveText("Червена чаша");
  await expect(title).toBeFocused();
  await button(page, /^Перваз: .+\. Сложи тук$/).press("Enter");
  await expect(title).toHaveText("Подреди стаята");
  await expect(title).toBeFocused();
  await expect(button(page, /^Червена чаша\. Перваз$/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await expect(button(page, /^Червена чаша\. Перваз$/)).toBeVisible();
  await expect(button(page, /\. Бюро$/)).toBeFocused();
});

test("the box says what the next level brings, and leads into the arranging", async ({ page }) => {
  await openShelf(page, [...TWO_DAYS, ...ALL_KEPT]);
  await enterRoom(page);
  await button(page, /^Кутия с панделка: До ниво \d+$/).click();
  await expect(panel(page)).toContainText(/Вътре: .+\./);
  await expect(button(page, "Виж наградите")).toBeVisible();
  await button(page, "Подреди стаята").click();
  await expect(panel(page).getByRole("heading", { level: 2 })).toHaveText("Подреди стаята");
  await button(page, "Готово").click();
  await expect(panel(page)).toHaveCount(0);
  await expect(button(page, /^Кутия с панделка/)).toBeFocused();
});

test("on the smallest phone a tap beside a place still finds it", async ({ page }) => {
  await openShelf(page, [...TWO_DAYS, ...ALL_KEPT], { window: SMALL_PHONE });
  await enterRoom(page);
  await button(page, /^Червена чаша\. Бюро$/).click();
  const place = room(page).locator('[data-place="floor"]');
  await expect(place).toBeVisible();
  const box = await place.boundingBox();
  if (!box) throw new Error("The place has no size.");
  await page.mouse.click(box.x + box.width / 2, box.y - 10);
  await expect(room(page).getByRole("status")).toContainText("Червена чаша");
  await expect(button(page, /^Червена чаша\. Под$/)).toBeVisible();
});
