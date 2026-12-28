// The guests at the window as a reader meets them. Who comes with which step is tested in core.companion.
import { COMPANION_NAME, giftsUpTo, ROOM_THING } from "@app/core/companion";
import { INTERNAL_ID } from "@app/core/contracts";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { type Cell, openShelf, readFor, shelfOf } from "./kept-reading.ts";

test.use({ locale: "bg-BG", timezoneId: "Europe/Sofia" });

const room = (page: Page): Locator => page.locator('[data-screen="companion.room"]');
const book = (page: Page): Locator => page.locator('[data-screen="sheet.guests"]');
const hero = (page: Page): Locator => shelfOf(page).getByRole("button", { name: /^Бодли/ });

const daysWithBook = (days: number): readonly Cell[] => [
  [
    `${INTERNAL_ID}:${COMPANION_NAME.name}:app`,
    { id: "app", version: COMPANION_NAME.version, name: "Бодли" },
  ],
  // No gift waits, or the shelf would tell of that first.
  ...giftsUpTo(20).map((code): Cell => [
    `${INTERNAL_ID}:${ROOM_THING.name}:${code}`,
    { id: code, version: ROOM_THING.version },
  ]),
  ...Array.from({ length: days }, (_, daysAgo) => readFor(25, daysAgo)),
];

test("the fifth step brings a guest, whom the shelf, the window and the guest book know", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openShelf(page, daysWithBook(5));
  await expect(hero(page)).toContainText("Имаме гост!");
  await hero(page).click();
  await room(page)
    .getByRole("button", { name: /^Прозорец: Кой наднича\? Белият заек!$/ })
    .click();
  await expect(room(page).locator(".room-panel")).toContainText("Луис Карол");
  await room(page).getByRole("button", { name: "Книга за гости" }).click();
  await expect(book(page)).toContainText("Гости досега: 1 от 12");
  await expect(book(page).getByRole("listitem")).toHaveCount(12);
  await expect(book(page).getByRole("listitem").first()).toContainText("Белият заек");
  await expect(book(page).getByText("Още пътува насам")).toHaveCount(11);
});

test("without a guest the window says when the next one comes", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openShelf(page, daysWithBook(4));
  await expect(hero(page)).not.toContainText("Имаме гост!");
  await hero(page).click();
  await room(page)
    .getByRole("button", { name: /^Прозорец: Тъмно е, звездите четат$/ })
    .click();
  const panel = room(page).locator(".room-panel");
  await expect(panel).toContainText("Зима е.");
  await expect(panel).toContainText(
    "Още една стъпчица и някой чука на прозореца. Стъпчица е ден с 20 минути четене.",
  );
});
