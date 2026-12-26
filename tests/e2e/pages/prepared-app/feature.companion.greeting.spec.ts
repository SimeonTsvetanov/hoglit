// The hedgehog greets whoever opens the app: once, only on the shelf, and in nobody's way.
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { EVENING, HOUR, openShelf, readFor, shelfOf } from "./kept-reading.ts";

const greeting = (page: Page): Locator => page.locator(".greeting[data-drawn]");
const atHome = (page: Page): Locator => shelfOf(page).locator(".companion-hero-hedgehog");

/** Counts the greetings from the start of the app on. */
async function countGreetings(page: Page): Promise<void> {
  await page.addInitScript(() => {
    let count = 0;
    let last: Element | null = null;
    new MutationObserver(() => {
      const now = document.querySelector(".greeting[data-drawn]");
      if (now === last) return;
      last = now;
      if (now === null) return;
      count += 1;
      document.documentElement.dataset["greetings"] = String(count);
    }).observe(document, { attributeFilter: ["data-drawn"], childList: true, subtree: true });
  });
}

const greetings = (page: Page): Promise<string | null> =>
  page.locator("html").getAttribute("data-greetings");

/** Waits until the part of the app that greets has come, and has had the time to begin. */
async function openWatchedShelf(page: Page): Promise<void> {
  const isThere = page.waitForResponse(/\/book-flights/);
  await openShelf(page, [readFor(25, 1)]);
  await isThere;
}

/** Goes to another app, and comes back when so much time has passed. */
async function comeBackAfter(page: Page, ms: number): Promise<void> {
  const show = (state: "hidden" | "visible"): Promise<void> =>
    page.evaluate((next) => {
      Object.defineProperty(document, "visibilityState", { value: next, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }, state);
  await show("hidden");
  await page.clock.setFixedTime(EVENING + HOUR + ms);
  await show("visible");
}

test("the hedgehog leaps out of its boat, and is back in it", async ({ page }) => {
  await countGreetings(page);
  await openWatchedShelf(page);
  await expect(greeting(page)).toBeAttached();
  await expect(atHome(page)).toBeHidden();
  await expect(greeting(page)).toHaveCount(0);
  await expect(atHome(page)).toBeVisible();
  expect(await greetings(page)).toBe("1");
});

test("a touch ends it, and counts where it lands", async ({ page }) => {
  await openWatchedShelf(page);
  await expect(greeting(page)).toBeAttached();
  await shelfOf(page).getByRole("button", { name: "Menu" }).click();
  await expect(page.locator('[data-screen="sheet.menu"]')).toBeVisible();
  await expect(greeting(page)).toHaveCount(0);
  await expect(atHome(page)).toHaveCSS("visibility", "visible");
});

test("it greets again after half an hour in another app, and not after a minute", async ({
  page,
}) => {
  await countGreetings(page);
  await openWatchedShelf(page);
  await expect.poll(() => greetings(page)).toBe("1");
  await expect(greeting(page)).toHaveCount(0);
  await comeBackAfter(page, 60_000);
  await comeBackAfter(page, HOUR);
  await expect.poll(() => greetings(page)).toBe("2");
});

test("it greets nobody who opens the app on another screen", async ({ page }) => {
  await countGreetings(page);
  await openShelf(page, [readFor(25, 1)]);
  await expect.poll(() => greetings(page)).toBe("1");
  await page.goto("/prepared-app/#main.settings");
  await page.reload();
  await expect(page.locator('[data-screen="main.settings"]')).toBeVisible();
  await comeBackAfter(page, HOUR);
  expect(await greetings(page)).toBeNull();
});

test("with less motion it stays in its boat", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await countGreetings(page);
  await openWatchedShelf(page);
  await comeBackAfter(page, HOUR);
  await expect(atHome(page)).toBeVisible();
  expect(await greetings(page)).toBeNull();
});
