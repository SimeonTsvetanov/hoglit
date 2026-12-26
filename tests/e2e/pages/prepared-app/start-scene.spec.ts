// The app begins with the rolled-up hedgehog, which covers it until it is drawn: how it goes on from there, and that it is never in the way.
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { openShelf, readFor, shelfOf } from "./kept-reading.ts";

const cover = (page: Page): Locator => page.locator(".start-scene");
const greeting = (page: Page): Locator => page.locator(".greeting[data-drawn]");
const atHome = (page: Page): Locator => shelfOf(page).locator(".companion-hero-hedgehog");

/** Starts the app of somebody who reads, on this screen. */
async function start(page: Page, screen = "main.shelf"): Promise<void> {
  await openShelf(page, [readFor(25, 1)]);
  await page.goto(`/prepared-app/?start#${screen}`);
}

/** Holds back a part of the app until the returned function is called. */
async function holdBack(page: Page, part: RegExp): Promise<() => void> {
  const wait = Promise.withResolvers<undefined>();
  await page.route(part, async (route) => {
    await wait.promise;
    await route.continue();
  });
  return () => {
    wait.resolve(undefined);
  };
}

test("the hedgehog comes out of the ball, and the shelf is seen when it rolls home", async ({
  page,
}) => {
  await start(page);
  await expect(greeting(page)).toBeAttached();
  await expect(cover(page)).toHaveCSS("opacity", "1");
  await expect(cover(page)).toHaveCount(0);
  await expect(greeting(page)).toHaveCount(0);
  await expect(atHome(page)).toBeVisible();
});

test("the ball lies where the one of the hedgehog will lie", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); // it does not rock, so its place can be read
  const letGo = await holdBack(page, /book-flights/); // so nobody takes the ball
  await start(page);
  const ball = await page.locator(".start-ball").boundingBox();
  const [width, height] = await page.evaluate(() => [innerWidth, innerHeight] as const);
  letGo();
  if (ball === null) throw new Error("There is no ball.");
  expect(ball.x + ball.width / 2).toBeCloseTo(width / 2, 0);
  expect(ball.y + ball.height * (222 / 376)).toBeCloseTo(height / 2, 0);
});

test("a touch ends it", async ({ page }) => {
  await start(page);
  await expect(greeting(page)).toBeAttached();
  await page.mouse.click(200, 400);
  await expect(greeting(page)).toHaveCount(0);
  await expect(cover(page)).toHaveCount(0);
  await expect(atHome(page)).toBeVisible();
});

test("with less motion the shelf is there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page);
  await expect(cover(page)).toHaveCount(0);
  await expect(atHome(page)).toBeVisible();
});

test("whoever opens the app on another screen has that before them", async ({ page }) => {
  await start(page, "main.settings");
  await expect(page.locator('[data-screen="main.settings"]')).toBeVisible();
  await expect(cover(page)).toHaveCount(0);
  await expect(greeting(page)).toHaveCount(0);
});

test("when what greets is slow, the shelf is seen all the same", async ({ page }) => {
  const letGo = await holdBack(page, /book-flights/);
  await start(page);
  await expect(shelfOf(page)).toBeAttached();
  await expect(cover(page)).toHaveCount(0, { timeout: 7000 });
  await expect(atHome(page)).toBeVisible();
  letGo();
});

test("when what greets cannot be fetched, nobody waits for it", async ({ page }) => {
  page.removeAllListeners("console"); // the browser writes there that a file is missing
  await page.route(/book-flights/, (route) => route.abort());
  await start(page);
  await expect(shelfOf(page)).toBeAttached();
  await expect(cover(page)).toHaveCount(0, { timeout: 2000 });
  await expect(atHome(page)).toBeVisible();
});
