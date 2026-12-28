// The rewards as a reader meets them: the note on the shelf, the cabinet and one reward from near. What earns one is tested in
// core.rewards. The name of this file is the id of the module, so it goes with the module.
import { COMPANION_NAME, giftsUpTo, ROOM_THING } from "@app/core/companion";
import { INTERNAL_ID } from "@app/core/contracts";
import { REWARD } from "@app/core/rewards";
import type { Locator, Page } from "@playwright/test";
import { openFromMenu } from "../../support/open-from-menu.ts";
import { expect, test } from "../../support/test.ts";
import { type Cell, knownBook, openShelf, readFor, shelfOf } from "./kept-reading.ts";

test.use({ locale: "bg-BG", timezoneId: "Europe/Sofia" });

const cabinet = (page: Page): Locator => page.locator('[data-screen="main.rewards"]');
const oneReward = (page: Page): Locator => page.locator('[data-screen="sheet.reward"]');
const reward = (page: Page, name: RegExp): Locator =>
  cabinet(page).getByRole("button", { name }).last();

const READER: readonly Cell[] = [
  ...knownBook("alice", "Под игото"),
  ...knownBook("walden", "Уолдън"),
  readFor(190, 0),
  readFor(120, 0, { bookId: "walden", mode: "listen" }),
  readFor(24, 1),
];

const earned = (code: string, isSeen: boolean): Cell => [
  `${INTERNAL_ID}:${REWARD.name}:${code}`,
  { id: code, version: REWARD.version, isSeen },
];

test("five hours of reading and listening on one day earn the medal, with its day", async ({
  page,
}) => {
  await openShelf(page, READER);
  await openFromMenu(page, "Награди");
  await expect(cabinet(page)).toContainText(/\d+ от 100 спечелени/);
  await expect(cabinet(page).getByRole("heading", { name: "Нови" })).toBeVisible();
  await expect(reward(page, /^Около глобуса\. Още не е спечелена/)).toBeVisible();

  await reward(page, /^Медал за пет часа\. Спечелена/).click();
  await expect(oneReward(page).getByRole("heading")).toHaveText("Медал за пет часа");
  await expect(oneReward(page)).toContainText(/5\sч за един ден/);
  await expect(oneReward(page)).toContainText("Спечелена на 23 декември 2026");
});

test("a reward that is still to come says how far it is", async ({ page }) => {
  await openShelf(page, READER);
  await openFromMenu(page, "Награди");
  await reward(page, /^Раницата\. Още не е спечелена/).click();
  await expect(oneReward(page)).toContainText("7 дни с книга, поред или не.");
  await expect(oneReward(page)).toContainText("2 от 7");
});

test("the shelf tells of a new reward once, and leads to the cabinet", async ({ page }) => {
  await openShelf(page, [earned("sit-20", false), earned("day-1", true)]);
  const news = shelfOf(page).getByRole("button", { name: /Нова награда/ });
  await expect(news).toContainText("Перото");
  await news.click();
  await expect(cabinet(page).getByRole("heading", { name: "Нови" })).toBeVisible();
  await page.goBack();
  await expect(news).toHaveCount(0);
  await page.reload();
  await expect(shelfOf(page)).toBeVisible();
  await expect(news).toHaveCount(0);
});

test("a new reader sees a hundred shapes and nothing to be sorry for", async ({ page }) => {
  await openShelf(page);
  await openFromMenu(page, "Награди");
  await expect(cabinet(page)).toContainText("0 от 100 спечелени");
  await expect(cabinet(page).getByRole("heading", { name: "Нови" })).toHaveCount(0);
  await expect(cabinet(page).getByRole("button", { name: /Още не е спечелена/ })).toHaveCount(100);
});

const room = (page: Page): Locator => page.locator('[data-screen="companion.room"]');
const inRoom = (page: Page, name: RegExp | string): Locator =>
  room(page).getByRole("button", { name });

/** Takes the medal of five hours from the cabinet into the room. */
async function carryMedal(page: Page): Promise<void> {
  await reward(page, /^Медал за пет часа\. Спечелена/).click();
  await oneReward(page).getByRole("button", { name: "Закачи в каютата" }).click();
  await expect(oneReward(page)).toHaveCount(0);
  await expect(room(page).locator(".room-panel").getByRole("heading", { level: 2 })).toHaveText(
    "Медал за пет часа",
  );
}

test("an earned reward goes into the room, hangs where the reader puts it, and stays there", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openShelf(page, READER);
  await openFromMenu(page, "Награди");
  await carryMedal(page);
  await inRoom(page, /^Стената с прозореца, място 1: свободно\. Сложи тук$/).click();
  await expect(room(page).getByRole("status")).toContainText("Медал за пет часа");
  await page.reload();
  await expect(inRoom(page, /^Медал за пет часа\. Стената с прозореца, място 1$/)).toBeVisible();
});

test("a reward is carried into the room that lies open below the cabinet", async ({ page }) => {
  const unwrapped = giftsUpTo(20).map((code): Cell => [
    `${INTERNAL_ID}:${ROOM_THING.name}:${code}`,
    { id: code, version: ROOM_THING.version },
  ]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  // One without a name is asked for it first, before its room.
  const named: Cell = [
    `${INTERNAL_ID}:${COMPANION_NAME.name}:app`,
    { id: "app", version: COMPANION_NAME.version, name: "Бодли" },
  ];
  await openShelf(page, [...READER, named, ...unwrapped]);
  await shelfOf(page).locator(".companion-hero").click();
  // The box in the room leads to the rewards when no gift waits.
  await inRoom(page, /^Кутия с панделка/).click();
  await inRoom(page, "Виж наградите").click();
  await carryMedal(page);
  await expect(room(page)).toHaveCount(1);
  await inRoom(page, "Прибери в сандъка").click();
  await expect(inRoom(page, /^Медал за пет часа/)).toBeVisible();
});

test("a reward that is still to come cannot hang anywhere", async ({ page }) => {
  await openShelf(page, READER);
  await openFromMenu(page, "Награди");
  await reward(page, /^Раницата\. Още не е спечелена/).click();
  await expect(oneReward(page).getByRole("heading")).toHaveText("Раницата");
  await expect(oneReward(page).getByRole("button", { name: "Закачи в каютата" })).toHaveCount(0);
});
