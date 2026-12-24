// A finger or a mouse that is dragged over the page. Only `turn` moves the place.
//
// Both are moved by the DevTools protocol. Playwright has no moving finger, and while a mouse button is down it runs a script in
// every frame, which ours refuses: `page.mouse.move` would wait for ever.
import type { CDPSession, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { numbered, showChapter } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

test.use({ hasTouch: true, viewport: { width: 412, height: 915 } });
test.beforeEach(async ({ page }) => {
  await openPage(page, { hasPolicy: true });
  await showChapter(page, numbered(6_000));
});

const shownWords = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() => window.bookPages.shownWords());

const connect = (page: Page): Promise<CDPSession> => page.context().newCDPSession(page);

test("a finger that is dragged over the page moves nothing", async ({ page }) => {
  const before = await shownWords(page);
  const finger = await connect(page);
  const touch = (type: "touchStart" | "touchMove", x: number) =>
    finger.send("Input.dispatchTouchEvent", { type, touchPoints: [{ x, y: 400 }] });
  await touch("touchStart", 380);
  for (const x of [340, 260, 180, 100]) await touch("touchMove", x);
  expect(await shownWords(page)).toEqual(before);
  await finger.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(400);
  expect(await shownWords(page)).toEqual(before);
});

test("a mouse that selects text beyond the page turns nothing", async ({ page }) => {
  const before = await shownWords(page);
  const mouse = await connect(page);
  const send = (type: "mousePressed" | "mouseMoved" | "mouseReleased", x: number, y: number) =>
    mouse.send("Input.dispatchMouseEvent", {
      type,
      x,
      y,
      button: "left",
      buttons: 1,
      clickCount: 1,
    });
  await send("mousePressed", 150, 400);
  await send("mouseMoved", 300, 700);
  await send("mouseMoved", 410, 850);
  await expect.poll(() => page.evaluate(() => window.bookPages.heard)).toContain("selection");
  await page.waitForTimeout(1_000); // longer than the engine waits before it turns by itself
  await send("mouseReleased", 410, 850);
  expect(await shownWords(page)).toEqual(before);
});
