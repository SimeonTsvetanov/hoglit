// Time with a book of paper as a reader meets it: added in the cabin with two touches, for any day and hour, and taken back with one.
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { openHome } from "./feature.companion.reader.ts";
import { KNOWS_THE_SHIP, namedAs, openShelf } from "./kept-reading.ts";

test.use({ locale: "bg-BG", timezoneId: "Europe/Sofia" });

const sheet = (page: Page): Locator => page.locator('[data-screen="sheet.by-hand"]');

async function openCabin(page: Page): Promise<Locator> {
  await openShelf(page, [namedAs("Бодли"), KNOWS_THE_SHIP]);
  await openHome(page, "Бодли");
  await page.getByRole("button", { name: "Хайде вътре", exact: true }).click();
  return page.locator('[data-screen="companion.room"]');
}

test("an hour with a book of paper fills the day, and can be taken back", async ({ page }) => {
  const cabin = await openCabin(page);
  await expect(cabin.locator(".room-name")).toContainText("0 от 30 мин");
  await cabin.getByRole("button", { name: "Добави време за четене" }).click();
  await sheet(page).getByRole("button", { name: "1 ч", exact: true }).click();
  await sheet(page).getByRole("button", { name: "Добави 1 ч" }).click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(cabin.locator(".room-name")).toContainText("60 мин");
  await cabin.getByRole("button", { name: "Добави време за четене" }).click();
  await expect(sheet(page).getByRole("listitem")).toHaveText("1 ч Четох · Днес, 20:00");
  await sheet(page).getByRole("button", { name: "Махни 1 ч" }).click();
  await expect(sheet(page).getByRole("listitem")).toHaveCount(0);
  await expect(cabin.locator(".room-name")).toContainText("0 от 30 мин");
});

test("the line can be moved with the keys, and the button says the amount", async ({ page }) => {
  const cabin = await openCabin(page);
  await cabin.getByRole("button", { name: "Добави време за четене" }).click();
  const line = sheet(page).getByRole("slider");
  await line.press("ArrowRight");
  await expect(sheet(page).getByRole("button", { name: "Добави 35 мин" })).toBeEnabled();
  await line.press("End");
  await expect(sheet(page).getByRole("button", { name: "Добави 4 ч" })).toBeEnabled();
});

test("a day of last month and its hour are chosen, and Back goes to the answers", async ({
  page,
}) => {
  const cabin = await openCabin(page);
  await cabin.getByRole("button", { name: "Добави време за четене" }).click();
  const all = sheet(page);
  await expect(all.getByRole("button", { name: "Час 20:30" })).toBeVisible();
  await all.getByRole("button", { name: "Ден Днес" }).click();
  await expect(all.getByRole("button", { name: "24 декември" })).toBeDisabled();
  await page.goBack();
  await expect(all.getByRole("button", { name: "Ден Днес" })).toBeFocused();
  await all.getByRole("button", { name: "Ден Днес" }).click();
  await all.getByRole("button", { name: "Предишният месец" }).click();
  await all.getByRole("button", { name: "14 ноември" }).click();
  await all.getByRole("slider").press("Home");
  await all.getByRole("button", { name: "15 мин по-късно" }).click();
  await all.getByRole("button", { name: "Готово" }).click();
  await expect(all.getByRole("button", { name: "Ден 14 ноември" })).toBeVisible();
  await all.getByRole("button", { name: "Добави 30 мин" }).click();
  await expect(all).toHaveCount(0);
  await expect(cabin.locator(".room-name")).toContainText("0 от 30 мин");
  await cabin.getByRole("button", { name: "Добави време за четене" }).click();
  await expect(all.getByRole("listitem")).toHaveText("30 мин Четох · 14 ноември, 0:15");
});

test("an hour that is not over yet goes back to the last possible one", async ({ page }) => {
  const cabin = await openCabin(page);
  await cabin.getByRole("button", { name: "Добави време за четене" }).click();
  await sheet(page).getByRole("button", { name: "Час 20:30" }).click();
  await sheet(page).getByRole("slider").press("End");
  await expect(sheet(page).locator(".hand-hour-span")).toContainText("20:30 – 21:00");
  // Later would end in the future.
  const later = sheet(page).getByRole("button", { name: "15 мин по-късно" });
  await expect(later).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Escape");
  await expect(sheet(page).getByRole("button", { name: "Час 20:30 – 21:00" })).toBeFocused();
});

test("an evening that goes over midnight has only its hours", async ({ page }) => {
  const cabin = await openCabin(page);
  await cabin.getByRole("button", { name: "Добави време за четене" }).click();
  const all = sheet(page);
  await all.getByRole("button", { name: "Ден Днес" }).click();
  await all.getByRole("button", { name: "22 декември" }).click();
  await all.getByRole("slider").press("End");
  await expect(all.locator(".hand-hour-span")).toHaveText("Вчера 23:45 – 0:15");
});

test("the arrows of the calendar stay in their place, and Escape goes one page back", async ({
  page,
}) => {
  const cabin = await openCabin(page);
  await cabin.getByRole("button", { name: "Добави време за четене" }).click();
  const all = sheet(page);
  await all.getByRole("button", { name: "Ден Днес" }).click();
  const earlier = all.getByRole("button", { name: "Предишният месец" });
  await expect(earlier).toBeVisible();
  // The page of the calendar still comes up for a moment.
  await all.evaluate((sheetNow) =>
    Promise.all(sheetNow.getAnimations({ subtree: true }).map(({ finished }) => finished)),
  );
  await earlier.press("Enter"); // November 2026 has six weeks, December five
  const inNovember = await earlier.boundingBox();
  const later = all.getByRole("button", { name: "Следващият месец" });
  await later.press("Enter");
  await expect(later).toHaveAttribute("aria-disabled", "true");
  await expect(later).toBeFocused();
  expect(await earlier.boundingBox()).toEqual(inNovember);
  await page.keyboard.press("Escape");
  await expect(all.getByRole("button", { name: "Ден Днес" })).toBeFocused();
});
