// The app without a connection.
import { expect, test } from "../support/test.ts";
import { titleOf, waitUntilKept } from "./versions.ts";

test.describe("after one visit the app opens without a connection", () => {
  for (const { locale, shelf, other, settings } of [
    { locale: "en-US", shelf: "Shelf", other: "Български", settings: "Настройки" },
    { locale: "bg-BG", shelf: "Рафт", other: "English", settings: "Settings" },
  ]) {
    test.describe(locale, () => {
      test.use({ locale });
      test("also a part never opened, and the other language", async ({ page, context }) => {
        await page.goto("/#main.shelf");
        await waitUntilKept(page);
        await context.setOffline(true);
        await page.reload();
        await expect(titleOf(page)).toHaveText(shelf);
        await page.goto("/#main.settings");
        await page.getByRole("button", { name: other }).click();
        await expect(page.getByRole("heading", { name: settings })).toBeVisible();
      });
    });
  }

  test("also at an address that does not exist", async ({ page, context }) => {
    await page.goto("/#main.shelf");
    await waitUntilKept(page);
    await context.setOffline(true);
    await page.goto("/wrong#main.shelf");
    await expect(titleOf(page)).toHaveText("Shelf");
  });
});
