// The clothes of the hedgehog as a reader meets them: the word on the shelf that something new came, the wardrobe, and what is
// worn afterwards everywhere. Which book brings which piece is tested beside the code.
import { COMPANION_NAME, GIFTS, OUTFIT, OUTFIT_ID, ROOM_THING } from "@app/core/companion";
import { INTERNAL_ID } from "@app/core/contracts";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import {
  type Cell,
  finishedBook,
  knownBook,
  openShelf,
  readFor,
  shelfOf as shelf,
} from "./kept-reading.ts";

test.use({ locale: "bg-BG", timezoneId: "Europe/Sofia" });

const hero = (page: Page): Locator => shelf(page).getByRole("button", { name: /^Бодли/ });
const room = (page: Page): Locator => page.locator('[data-screen="companion.room"]');
const wardrobe = (page: Page): Locator => page.locator('[data-screen="sheet.wardrobe"]');
/** The drawings that the hedgehog wears somewhere, from the neck up. */
const worn = async (inside: Locator, className: string): Promise<readonly (string | undefined)[]> =>
  inside
    .locator(`${className} use`)
    .evaluateAll((all) => all.map((one) => one.getAttribute("href")?.split("#")[1]));

const NAMED: Cell = [
  `${INTERNAL_ID}:${COMPANION_NAME.name}:app`,
  { id: "app", version: COMPANION_NAME.version, name: "Бодли" },
];
/** So many books, each read for ten minutes on a day of its own and finished. The first gifts are unwrapped, so none waits. */
const finished = (count: number): readonly Cell[] => [
  NAMED,
  ...GIFTS.slice(0, 5).map(({ code }): Cell => [
    `${INTERNAL_ID}:${ROOM_THING.name}:${code}`,
    { id: code, version: ROOM_THING.version },
  ]),
  ...Array.from({ length: count }, (_, index) => [
    ...knownBook(`book-${String(index)}`, `Книга ${String(index + 1)}`, true),
    readFor(10, index, { bookId: `book-${String(index)}` }),
    finishedBook(`book-${String(index)}`, index),
  ]).flat(),
];
const wears = (record: Readonly<Record<string, unknown>>): Cell => [
  `${INTERNAL_ID}:${OUTFIT.name}:${OUTFIT_ID}`,
  { id: OUTFIT_ID, version: OUTFIT.version, ...record },
];

async function openWardrobe(page: Page): Promise<void> {
  await hero(page).click();
  await room(page)
    .getByRole("button", { name: /^Легло/ })
    .click();
  await room(page).getByRole("button", { name: "Отвори гардероба" }).click();
}

test("a finished book brings something to wear, and the hedgehog has it on everywhere", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openShelf(page, finished(3));
  await expect(hero(page)).toContainText("Нова дреха");
  expect(await worn(shelf(page), ".companion-hero-hedgehog")).toEqual(["beanie"]);

  await openWardrobe(page);
  await expect(wardrobe(page)).toContainText("3 от 24 дрехи");
  await expect(wardrobe(page)).toContainText("С книга 5");
  await wardrobe(page).getByRole("button", { name: "Барета, ново" }).click();
  await wardrobe(page).getByRole("button", { name: "Червен шал, ново" }).click();
  await expect(wardrobe(page).getByRole("button", { name: /^Барета/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect.poll(() => worn(wardrobe(page), ".wardrobe-hedgehog")).toEqual(["scarf", "beret"]);

  await wardrobe(page).getByRole("button", { name: "Затвори" }).click();
  await expect.poll(() => worn(room(page), ".room-hedgehog")).toEqual(["scarf", "beret"]);
  await page.goto("/prepared-app/#main.shelf");
  await page.reload();
  await expect(hero(page)).toBeVisible();
  expect(await worn(shelf(page), ".companion-hero-hedgehog")).toEqual(["scarf", "beret"]);
  // It was seen, so nobody is told of it again.
  await expect(hero(page)).not.toContainText("Нова дреха");
});

test("it can wear nothing, and then again what belongs to its age", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openShelf(page, [...finished(1), wears({ head: "beret", seen: 3 })]);
  await openWardrobe(page);
  // The three that were seen once stay, also where only one book is known.
  await expect(wardrobe(page)).toContainText("3 от 24 дрехи");
  const head = wardrobe(page).getByRole("region", { name: "На главата" });
  await head.getByRole("button", { name: "Без нищо" }).click();
  await expect.poll(() => worn(wardrobe(page), ".wardrobe-hedgehog")).toEqual([]);
  await head.getByRole("button", { name: "Както обикновено" }).click();
  await expect.poll(() => worn(wardrobe(page), ".wardrobe-hedgehog")).toEqual(["beanie"]);
});

test("whoever has finished no book yet sees what will come", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openShelf(page, [NAMED, readFor(5, 0)]);
  await openWardrobe(page);
  await expect(wardrobe(page)).toContainText("0 от 24 дрехи");
  await expect(wardrobe(page).getByText("С книга 1", { exact: true })).toBeVisible();
});
