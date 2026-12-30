// The picture for sharing as a reader meets it: they see it first, and then hand it to another app or keep it.
import { readFileSync } from "node:fs";
import { EARLIER_GROWTH } from "@app/core/companion";
import { INTERNAL_ID } from "@app/core/contracts";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { hedgehog, openHome } from "./feature.companion.reader.ts";
import { type Cell, KNOWS_THE_SHIP, namedAs, openShelf, readFor } from "./kept-reading.ts";

test.use({ locale: "bg-BG", timezoneId: "Europe/Sofia" });

const sheet = (page: Page): Locator => page.locator('[data-screen="sheet.card"]');
/** Read for years before this device. */
const grown = (tenths: number, days: number): Cell => [
  `${INTERNAL_ID}:${EARLIER_GROWTH.name}:app`,
  { id: "app", version: EARLIER_GROWTH.version, tenths, days },
];

async function openCard(page: Page, cells: readonly Cell[]): Promise<Locator> {
  await openShelf(page, [namedAs("Бодли"), KNOWS_THE_SHIP, ...cells]);
  await openHome(page, "Бодли");
  await hedgehog(page).getByRole("button", { name: "Картинка за споделяне" }).click();
  const picture = sheet(page).getByRole("img");
  await expect
    .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBe(1080);
  return picture;
}

test("the picture says what is on it, and is kept as a file", async ({ page }) => {
  const picture = await openCard(page, [grown(552_050, 1_803)]);
  await expect(picture).toHaveAccessibleName(/^Бодли в лодката пред кораба си, ниво \d+$/);
  const download = page.waitForEvent("download");
  await sheet(page).getByRole("button", { name: "Запази картинката" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^hoglit-\d+\.jpg$/);
  // The first bytes of every JPEG.
  expect([...readFileSync(await file.path()).subarray(0, 2)]).toEqual([0xff, 0xd8]);
  await expect(sheet(page).getByRole("status")).toContainText("hoglit-");
});

test("where the browser has a window for it, the picture goes to another app", async ({ page }) => {
  await page.addInitScript(() => {
    const shared: string[] = [];
    Object.assign(window, { shared });
    navigator.canShare = () => true;
    navigator.share = (what) => {
      shared.push(...(what?.files ?? []).map(({ name, type }) => `${name} ${type}`));
      return Promise.resolve();
    };
  });
  await openCard(page, []);
  await sheet(page).getByRole("button", { name: "Сподели" }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { shared: string[] }).shared)) // because the page above has put it there
    .toEqual(["hoglit-1.jpg image/jpeg"]);
});

test("the picture of the year says its numbers, and no title", async ({ page }) => {
  await openShelf(page, [namedAs("Бодли"), KNOWS_THE_SHIP, readFor(90, 0)]);
  await openHome(page, "Бодли");
  await hedgehog(page).getByRole("button", { name: "Моята година" }).click();
  const year = page.locator('[data-screen="sheet.year"]');
  await expect(year.getByRole("img")).toHaveAccessibleName(
    /^Бодли и аз през \d{4}: 1 ч с книга, 1 ден с книга, 1 ден поред$/,
  );
});
