// Time with a book of paper as a reader meets it: added in the cabin with two touches, and taken back with one.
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
  await expect(sheet(page).getByRole("listitem")).toHaveText("1 ч Четох · Днес");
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
