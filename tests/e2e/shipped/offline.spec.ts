// The app without a connection.
import { passFirstRunByHand } from "../support/open-book.ts";
import { expect, test } from "../support/test.ts";
import { PHONE, setWindow } from "../support/windows.ts";
import { titleOf, waitUntilKept } from "./versions.ts";

test.describe("after one visit the app opens without a connection", () => {
  for (const { locale, shelf, other, settings } of [
    { locale: "en-US", shelf: "Shelf", other: "Български", settings: "Настройки" },
    { locale: "bg-BG", shelf: "Рафт", other: "English", settings: "Settings" },
  ]) {
    test.describe(locale, () => {
      test.use({ locale });
      test("also a part never opened, and the other language", async ({ page, context }) => {
        await setWindow(page, PHONE);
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
    await setWindow(page, PHONE);
    await page.goto("/#main.shelf");
    await waitUntilKept(page);
    await context.setOffline(true);
    await page.goto("/wrong#main.shelf");
    await expect(titleOf(page)).toHaveText("Shelf");
  });

  test("in a wide window with the hedgehog on the left page, which comes after the first run", async ({
    page,
    context,
  }) => {
    await setWindow(page, { ...PHONE, width: 1280, height: 800 });
    await page.goto("/");
    await waitUntilKept(page);
    await passFirstRunByHand(page);
    const hedgehog = page.locator('[data-screen="companion.home"]').getByRole("img");
    await expect(hedgehog).toBeVisible();
    await context.setOffline(true);
    await page.goto("/wrong#main.shelf");
    await expect(hedgehog).toBeVisible();
  });
});
