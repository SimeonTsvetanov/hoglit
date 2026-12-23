// An app at rest costs no battery: nobody asks for a frame, and one that moves stops by itself. The frame loop is tested
// in Node, in app/src/shell/motion/movement.test.ts; here it runs on the frames of a browser.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { OPEN_FOLD, setWindow } from "../../support/windows.ts";
import { headingOf, openPage, press, screenOf } from "./layers.ts";

declare global {
  interface Window {
    /** How many frames the page has asked for so far. */
    askedFrames: number;
  }
}

/** Counts the frames from before the first script of the page. */
async function countFrames(page: Page): Promise<() => Promise<number>> {
  await page.addInitScript(() => {
    const ask = window.requestAnimationFrame.bind(window);
    window.askedFrames = 0;
    window.requestAnimationFrame = (draw) => {
      window.askedFrames += 1;
      return ask(draw);
    };
  });
  return () => page.evaluate(() => window.askedFrames);
}

/** Waits a third of a second, in which an app that does not rest would ask for about 20 frames. */
const rest = (page: Page): Promise<void> =>
  page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 333)));

test("starting, opening, closing and folding ask for no frame", async ({ page }) => {
  const askedFrames = await countFrames(page);
  await openPage(page);
  await press(page, "open main.a");
  await setWindow(page, OPEN_FOLD);
  await expect(page.locator("main")).toHaveAttribute("data-pages", "2");
  await press(page, "Close");
  await rest(page);
  expect(await askedFrames()).toBe(0);
});

test("a movement is drawn until it is still, and no frame is asked for after it", async ({
  page,
}) => {
  const askedFrames = await countFrames(page);
  await openPage(page, { at: "#main.moving" });
  await press(page, "move");
  const times = screenOf(page, "main.moving").locator("output");
  await expect(times).not.toBeEmpty();
  const drawnAt = (await times.innerText()).split(" ").map(Number);
  expect(drawnAt.length).toBeGreaterThan(2);
  expect(drawnAt).toEqual(drawnAt.toSorted((one, other) => one - other));
  await rest(page);
  expect(await askedFrames()).toBe(drawnAt.length);
});

test.describe("with less motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("a movement draws its end at once", async ({ page }) => {
    const askedFrames = await countFrames(page);
    await openPage(page, { at: "#main.moving" });
    await expect(headingOf(page, "main.moving")).toBeFocused();
    await press(page, "move");
    await expect(screenOf(page, "main.moving").locator("output")).toHaveText("Infinity");
    expect(await askedFrames()).toBe(0);
  });
});
