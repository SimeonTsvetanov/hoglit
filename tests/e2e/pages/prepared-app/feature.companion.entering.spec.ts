// The hedgehog goes into its room through the door of its burrow, and comes back into its boat. The wait for the room has no words.
import { OUTFIT, OUTFIT_ID } from "@app/core/companion";
import { INTERNAL_ID } from "@app/core/contracts";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { type Cell, namedAs, openShelf, readFor, shelfOf } from "./kept-reading.ts";

const NAMED = namedAs("Quill");
const CROWNED: Cell = [
  `${INTERNAL_ID}:${OUTFIT.name}:${OUTFIT_ID}`,
  { id: OUTFIT_ID, version: OUTFIT.version, seen: 24, head: "crown" },
];
const burrow = (page: Page): Locator => page.locator(".entering");
const room = (page: Page): Locator => page.locator('[data-screen="companion.room"]');
const hero = (page: Page): Locator => shelfOf(page).getByRole("button", { name: "Quill" });
/** Its picture in the boat. */
const inBoat = (page: Page): Locator => shelfOf(page).locator(".companion-hero-hedgehog");
const close = (page: Page): Locator => room(page).getByRole("button", { name: "Close" });

test("it leaves its boat, goes in with its clothes, and sits on its rug", async ({ page }) => {
  await openShelf(page, [NAMED, CROWNED, readFor(35, 0)]);
  await hero(page).click();
  await expect(burrow(page).locator('use[href$="#crown"]')).toBeAttached();
  await expect(burrow(page)).toHaveAttribute("aria-hidden", "true");
  await expect(inBoat(page)).toBeHidden();
  await expect(room(page).getByRole("heading", { level: 1 })).toBeFocused();
  await expect(burrow(page)).toHaveCount(0);
  await expect(room(page).locator(".room-hedgehog")).toBeVisible();
  await expect(inBoat(page)).toHaveCSS("visibility", "visible"); // below the room, for whoever comes back
});

test("it leaps back into its boat when the room is left, and the shelf can be used at once", async ({
  page,
}) => {
  await openShelf(page, [NAMED, readFor(35, 0)]);
  await hero(page).click();
  await expect(burrow(page)).toHaveCount(0);
  await close(page).click();
  await expect(page.locator(".leaping-home")).toHaveCount(1);
  await expect(hero(page)).toBeFocused();
  await expect(page.locator(".leaping-home")).toHaveCount(0);
  await expect(inBoat(page)).toBeVisible();
  // A second time the room is there at once, and it goes in through the door all the same.
  await hero(page).click();
  await expect(burrow(page)).toHaveCount(1);
  await expect(burrow(page)).toHaveCount(0);
  await expect(room(page).locator(".room-hedgehog")).toBeVisible();
});

test("it knocks while the room is on its way, and whoever does not want to wait can leave", async ({
  page,
}) => {
  await page.route(/\/room-entry.*\.js$/, () => undefined); // it never comes
  await openShelf(page, [NAMED, readFor(35, 0)]);
  await hero(page).click();
  await expect(burrow(page)).toHaveCount(1);
  await expect(page.getByText("Opening…")).toHaveCount(0);
  await expect(close(page)).toBeVisible();
  await expect(burrow(page)).toHaveCount(1);
  await close(page).click();
  await expect(room(page)).toHaveCount(0);
  await expect(page.locator(".flight")).toHaveCount(0);
  await expect(inBoat(page)).toBeVisible();
});

test("it stays in its boat until all of the burrow is drawn, and never comes in pieces", async ({
  page,
}) => {
  let release = (): void => undefined;
  const isReleased = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/burrow-.*\.svg$/, async (route) => {
    await isReleased;
    await route.continue();
  });
  await openShelf(page, [NAMED, readFor(35, 0)]);
  await hero(page).click();
  await expect(burrow(page)).toBeAttached();
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 700)));
  await expect(burrow(page)).toBeHidden();
  await expect(inBoat(page)).toBeVisible();
  release();
  await expect(burrow(page)).toBeVisible();
  await expect(inBoat(page)).toBeHidden();
  await expect(burrow(page)).toHaveCount(0);
  await expect(room(page).locator(".room-hedgehog")).toBeVisible();
});

test("without the pictures of the burrow the room is there by itself", async ({ page }) => {
  page.removeAllListeners("console"); // the browser writes there what did not load
  await page.route(/\/burrow-.*\.svg$/, (route) => route.abort());
  await openShelf(page, [NAMED, readFor(35, 0)]);
  await hero(page).click();
  await expect(room(page).locator(".room-hedgehog")).toBeVisible();
  await expect(burrow(page)).toHaveCount(0);
  await expect(inBoat(page)).toBeVisible();
});

test("a room that does not load says so, and nothing lies over that", async ({ page }) => {
  page.removeAllListeners("console"); // the browser and React write there what did not load
  page.removeAllListeners("pageerror");
  await page.route(/\/room-entry.*\.js$/, (route) => route.abort());
  await openShelf(page, [NAMED, readFor(35, 0)]);
  await hero(page).click();
  await expect(room(page).getByRole("button", { name: "Try again" })).toBeVisible();
  await expect(page.locator(".flight")).toHaveCount(0);
  await close(page).click();
  await expect(inBoat(page)).toBeVisible();
});

test("a tap goes past it once the room is there", async ({ page }) => {
  await openShelf(page, [NAMED, readFor(35, 0)]);
  await hero(page).click();
  await expect(burrow(page)).toHaveCount(0);
  await close(page).click();
  await hero(page).click();
  await expect(room(page).locator(".room-hedgehog")).toBeAttached();
  await burrow(page).dispatchEvent("click");
  await expect(burrow(page)).toHaveCount(0, { timeout: 300 });
});

test("with less motion the room is just there", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openShelf(page, [NAMED, readFor(35, 0)]);
  await page.evaluate(() => {
    new MutationObserver(() => {
      if (document.querySelector(".flight") !== null) document.title = "moved";
    }).observe(document.body, { childList: true, subtree: true });
  });
  await hero(page).click();
  await expect(room(page).locator(".room-hedgehog")).toBeVisible();
  await close(page).click();
  await expect(room(page)).toHaveCount(0);
  await expect(page).not.toHaveTitle("moved");
});
