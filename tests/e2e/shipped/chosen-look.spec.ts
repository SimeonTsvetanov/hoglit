// The look that the reader chooses, in the app as it ships.
import type { Page } from "@playwright/test";
import { expect, test } from "../support/test.ts";

const NOON = new Date("2026-12-23T12:00+02:00");
const NIGHT = new Date("2026-12-23T22:00+02:00");

const root = (page: Page) => page.locator("html");
const lookSection = (page: Page) => page.getByRole("region", { name: "Look" });

// Without the worker, which would answer for the script that is held up below.
test.use({ timezoneId: "Europe/Sofia", serviceWorkers: "block" });

test("a fixed look stays at noon, at night and after a restart, from the first paint on; Automatic follows the day again", async ({
  page,
}) => {
  await page.clock.setFixedTime(NOON);
  await page.goto("/#main.settings");
  const button = (name: RegExp) => lookSection(page).getByRole("button", { name });
  await expect(button(/^Automatic/)).toHaveAttribute("aria-pressed", "true");
  await button(/^Dusk/).click();
  await expect(root(page)).toHaveAttribute("data-look", "dusk");
  await expect(button(/^Dusk/)).toHaveAttribute("aria-pressed", "true");
  await expect(button(/^Automatic/)).toHaveAttribute("aria-pressed", "false");

  // The app itself never comes, so only the first script can have shown the look.
  await page.route(/assets\/index-.*\.js/, () => undefined);
  await page.reload({ waitUntil: "commit" });
  await expect(root(page)).toHaveAttribute("data-look", "dusk");
  await page.unroute(/assets\/index-.*\.js/);
  await page.reload();
  await expect(button(/^Dusk/)).toHaveAttribute("aria-pressed", "true");
  await button(/^Glass/).click();
  await page.clock.setFixedTime(NIGHT);
  await page.reload();
  await expect(button(/^Glass/)).toHaveAttribute("aria-pressed", "true");
  await expect(root(page)).toHaveAttribute("data-look", "glass");

  // A browser that has lost the copy: the record brings the look back.
  await page.evaluate(() => {
    localStorage.clear();
  });
  await page.reload();
  await expect(button(/^Glass/)).toHaveAttribute("aria-pressed", "true");
  await expect(root(page)).toHaveAttribute("data-look", "glass");
  await button(/^Automatic/).click();
  await expect(root(page)).toHaveAttribute("data-look", "dusk");
});
