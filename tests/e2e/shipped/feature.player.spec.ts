// An audiobook in the app as it ships: its own storage, its own security policy and no connection. AC-25 of docs/SPEC.md. What
// each button does is tried in ../pages/app. The name of this file is the id of the module, so it goes with the module.
import type { BrowserContext, Page } from "@playwright/test";
import { pick, recording } from "../support/given-files.ts";
import { passFirstRunByHand, shelfOf } from "../support/open-book.ts";
import { openWithProfile } from "../support/profile.ts";
import { expect, test } from "../support/test.ts";
import { waitUntilKept } from "./versions.ts";

const playerOf = (page: Page) => page.locator('[data-screen="full.player"]');
const placeOf = async (page: Page) => Number(await playerOf(page).getByRole("slider").inputValue());

async function openApp(browser: BrowserContext): Promise<Page> {
  const page = await browser.newPage();
  await page.goto("/");
  await expect(shelfOf(page).getByRole("heading", { level: 1 })).toBeVisible();
  return page;
}

test("an audiobook of two files is heard, and goes on the next day at its second, without a connection", async ({
  playwright,
  browserName,
  launchOptions,
  baseURL,
}, testInfo) => {
  test.setTimeout(60_000); // because the browser begins twice here, and a slow machine of GitHub came to its 30 seconds in the second one
  const openBrowser = () =>
    openWithProfile(
      { playwright, browserName, launchOptions, baseURL },
      testInfo.outputPath("profile"),
    );
  const today = await openBrowser();
  const page = await openApp(today);
  await passFirstRunByHand(page);
  await waitUntilKept(page);
  const chapters = ["Out", "Home"].map((title, at) =>
    recording(`${title}.mp3`, { seconds: 90, album: "The Sea", title, track: at + 1 }),
  );
  await pick(page, chapters);
  await shelfOf(page).getByRole("button", { name: "The Sea", exact: true }).click();
  await playerOf(page).getByRole("button", { name: "Play" }).click();
  await playerOf(page).getByRole("button", { name: "Next chapter" }).click();
  await playerOf(page).getByRole("button", { name: "Forward 30 seconds" }).click();
  await expect.poll(() => placeOf(page)).toBeGreaterThan(31);
  // The browser ends while the sound plays, as a phone ends an app.
  await today.close();

  const tomorrow = await openBrowser();
  await tomorrow.setOffline(true);
  const next = await openApp(tomorrow);
  await shelfOf(next).getByRole("button", { name: "The Sea", exact: true }).click();
  await expect(playerOf(next)).toContainText("Home");
  await expect.poll(() => placeOf(next)).toBeGreaterThanOrEqual(30);
  await playerOf(next).getByRole("button", { name: "Play" }).click();
  await expect.poll(() => placeOf(next)).toBeGreaterThan(32);
  await tomorrow.close();
});
