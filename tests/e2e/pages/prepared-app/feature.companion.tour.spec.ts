// The tour of the finished ship: seven taps on the sign of the app in About. Everything is there to look at, and nothing of it is kept.
import { INTERNAL_ID } from "@app/core/contracts";
import { openFromMenu } from "../../support/open-from-menu.ts";
import { expect, test } from "../../support/test.ts";
import { namedAs, openShelf } from "./kept-reading.ts";
import { PHONE, setWindow } from "../../support/windows.ts";

test("the seventh tap on the sign shows the finished ship, and the reader's own stays as it is", async ({
  page,
}) => {
  await setWindow(page, PHONE);
  await openShelf(page, [namedAs("Quill")]);
  await openFromMenu(page, "About Hoglit");
  const sign = page.locator('[data-screen="main.about"] .about-mark');
  for (let tap = 1; tap < 7; tap++) await sign.click();
  const room = page.locator('[data-screen="main.tour"]');
  await expect(room).toHaveCount(0);
  await sign.click();
  await expect(room).toBeVisible();
  await expect(page.locator(".entering")).toHaveCount(0);
  await expect(room.getByText("Level 100")).toBeVisible();

  // The rug lies under the things that stand on it: a tap on the jar is for the jar.
  await room.locator('[data-thing="jar"]').click();
  await expect(page.getByRole("heading", { name: /finds/i }).first()).toBeVisible();
  await page.keyboard.press("Escape");
  await room.getByRole("button", { name: "Close" }).click();
  await expect(room).toHaveCount(0);
  const kept = await page.evaluate(() => Object.keys(sessionStorage));
  expect(kept.filter((key) => /:(roomThing|outfit|openedFinds):/.test(key))).toEqual([]);
  expect(kept.some((key) => key.startsWith(INTERNAL_ID))).toBe(true);
});

test("its address opens it too", async ({ page }) => {
  await page.goto("/prepared-app/#main.tour");
  const tour = page.locator('[data-screen="main.tour"]');
  await expect(tour.getByText("Level 100")).toBeVisible();

  // A phone cut a round clip path within another one as a rectangle, and the sea ran over the ring of the window.
  await expect(tour.locator("[clip-path]").first()).toBeAttached();
  await expect(tour.locator("[clip-path] [clip-path]")).toHaveCount(0);
});
