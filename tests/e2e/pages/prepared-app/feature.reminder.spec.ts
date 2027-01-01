// The reminder of a phone, on one that is made up: when it asks, what it plans, and its section in Settings. The phone itself is tried
// in tests/e2e/android. The name of this file is the id of the module, so it goes with the module.
import type { Page } from "@playwright/test";
import { openFromMenu } from "../../support/open-from-menu.ts";
import { passFirstRunByHand } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import { type Cell, EVENING, HOUR, readFor } from "./kept-reading.ts";

test.use({ locale: "en-GB", timezoneId: "Europe/Sofia" });

const REMINDS = "/prepared-app/?reminds";
const section = (page: Page) =>
  page.locator('[data-screen="main.settings"]').getByRole("region", { name: "Reading reminder" });
const answer = (page: Page, name: string) => section(page).getByRole("button", { name });
const timesAsked = (page: Page) => page.evaluate(() => window.phone.timesAsked());
const planned = (page: Page) => page.evaluate(() => window.phone.planned());
const firstMoment = async (page: Page) => (await planned(page))[0]?.at;

/** Opens the shelf at noon on 2026-12-23, with what was read before. */
async function openAtNoon(page: Page, cells: readonly Cell[] = []): Promise<void> {
  await page.clock.install({ time: EVENING - 8 * HOUR });
  await page.addInitScript((kept) => {
    if (sessionStorage.length > 0) return;
    for (const [key, record] of kept) sessionStorage.setItem(key, JSON.stringify(record));
  }, cells);
  await page.goto(`${REMINDS}#main.shelf`);
}

test("the phone asks once, on the home screen after the first run", async ({ page }) => {
  await page.goto(REMINDS);
  await expect.poll(async () => (await planned(page)).length).toBeGreaterThan(0);
  await page.waitForTimeout(2000); // longer than the home screen has to rest before the question
  expect(await timesAsked(page)).toBe(0);
  await passFirstRunByHand(page);
  await expect.poll(() => timesAsked(page)).toBe(1);
});

test("it reminds at eight, in the words of the hedgehog, and says how little is missing", async ({
  page,
}) => {
  await openAtNoon(page, [readFor(18, 0)]);
  await expect.poll(() => firstMoment(page)).toBe("2026-12-23T20:00");
  const [today, tomorrow] = await planned(page);
  expect(today?.title).toBe("Quill");
  expect(today?.text).toMatch(/12\smins?/);
  expect(tomorrow?.at).toBe("2026-12-24T20:00");
  expect(tomorrow?.text).not.toBe(today?.text);
});

test("it leaves out a day whose goal is reached", async ({ page }) => {
  await openAtNoon(page, [readFor(30, 0)]);
  await expect.poll(() => firstMoment(page)).toBe("2026-12-24T20:00");
});

test("Settings move the hour and turn it off, and both are kept", async ({ page }) => {
  await openAtNoon(page);
  await page.evaluate(() => window.phone.body.ask());
  await openFromMenu(page, "Settings");
  await expect(answer(page, "Yes")).toHaveAttribute("aria-pressed", "true");
  await expect(section(page)).toContainText("Every day at 8:00 PM");
  await section(page).getByRole("slider").press("ArrowRight");
  await expect(section(page)).toContainText("Every day at 8:30 PM");
  await expect.poll(() => firstMoment(page)).toBe("2026-12-23T20:30");
  await answer(page, "No").click();
  await expect.poll(() => planned(page)).toEqual([]);
  await expect(section(page).getByRole("slider")).toHaveCount(0);
  await page.reload();
  await expect(answer(page, "No")).toHaveAttribute("aria-pressed", "true");
});

test("whoever has refused finds the way to the settings of the phone", async ({ page }) => {
  await openAtNoon(page);
  await page.evaluate(async () => {
    window.phone.answer("refused");
    await window.phone.body.ask();
  });
  await openFromMenu(page, "Settings");
  await expect(answer(page, "No")).toHaveAttribute("aria-pressed", "true");
  await expect(section(page)).not.toContainText("Allow them");
  await answer(page, "Yes").click();
  await expect(section(page)).toContainText("Allow them in its settings");
  await answer(page, "Open the phone's settings").click();
  await page.evaluate(() => {
    window.phone.answer("given");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(answer(page, "Yes")).toHaveAttribute("aria-pressed", "true");
  await expect(section(page)).not.toContainText("Allow them");
});

test("a browser cannot remind, and Settings say nothing of it", async ({ page }) => {
  await page.goto("/prepared-app/#main.shelf");
  await openFromMenu(page, "Settings");
  await expect(page.getByRole("region", { name: "Language" })).toBeVisible();
  await expect(section(page)).toHaveCount(0);
});
