// What hands do on a comic: taps, a finger that pushes, two fingers that make it larger, and the wheel.
import type { Page } from "@playwright/test";
import { createFinger } from "../../support/hold-finger.ts";
import { expect, test } from "../../support/test.ts";
import { namesOn, openComic, seenOn, turnOn } from "./comics.ts";

test.use({ hasTouch: true, viewport: { width: 400, height: 800 } });

const heardOn = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() => [...window.fixedPages.heard]);

test("a tap at the edge is heard at once, and one in the middle when no second one comes", async ({
  page,
}) => {
  await openComic(page);
  await page.mouse.click(380, 400);
  expect(await heardOn(page)).toEqual(["tap 0.9"]);
  await page.mouse.click(200, 400);
  await expect.poll(() => heardOn(page)).toEqual(["tap 0.9", "tap 0.5"]);
});

test("two taps make the page larger where they touch, and two more make it whole again", async ({
  page,
}) => {
  await openComic(page);
  await page.mouse.dblclick(200, 250);
  await expect.poll(() => seenOn(page)).toMatchObject([{ width: 1000, height: 1500 }]);
  const [larger] = await seenOn(page);
  // The point under the finger was a quarter down the page, and it still is.
  expect((250 - (larger?.top ?? 0)) / 1500).toBeCloseTo(0.25, 1);
  await page.mouse.dblclick(200, 250);
  await expect.poll(() => seenOn(page)).toMatchObject([{ width: 400, height: 600 }]);
  expect(await heardOn(page)).toEqual([]);
});

test("a finger moves a larger page as far as its edge, and turns nothing", async ({ page }) => {
  await openComic(page);
  await page.mouse.dblclick(200, 400);
  await expect.poll(() => seenOn(page)).toMatchObject([{ width: 1000 }]);
  const finger = await createFinger(page);
  await finger.down({ x: 100, y: 200 });
  await finger.moveTo({ x: 390, y: 700 });
  await finger.up();
  await finger.down({ x: 100, y: 200 });
  await finger.moveTo({ x: 390, y: 700 });
  await finger.up();
  expect(await seenOn(page)).toMatchObject([{ name: "1 / 7", left: 0, top: 0 }]);
  expect(await heardOn(page)).toEqual([]);
});

test("the next page is seen whole again", async ({ page }) => {
  await openComic(page);
  await page.mouse.dblclick(200, 400);
  await turnOn(page, "forward");
  expect(await seenOn(page)).toMatchObject([{ name: "2 / 7", width: 400, height: 600 }]);
});

for (const slideMs of [0, 250]) {
  test(`a finger pushes the page to the next one, with a movement of ${String(slideMs)} ms`, async ({
    page,
  }) => {
    await openComic(page, {}, { slideMs });
    const finger = await createFinger(page);
    await finger.down({ x: 350, y: 400 });
    await finger.moveTo({ x: 60, y: 410 });
    await finger.up();
    await expect.poll(() => heardOn(page)).toEqual(["swipe forward"]);
    await expect.poll(() => seenOn(page)).toMatchObject([{ name: "2 / 7", left: 0 }]);
    await finger.down({ x: 60, y: 400 });
    await finger.moveTo({ x: 350, y: 410 });
    await finger.up();
    await expect.poll(() => seenOn(page)).toMatchObject([{ name: "1 / 7", left: 0 }]);
  });
}

test("the page goes along with the finger, and back when it was moved only a little", async ({
  page,
}) => {
  await openComic(page, {}, { slideMs: 200 });
  const finger = await createFinger(page);
  await finger.down({ x: 300, y: 400 });
  await finger.moveTo({ x: 260, y: 400 });
  await page.waitForTimeout(400); // because a quick finger would turn
  expect((await seenOn(page)).find(({ name }) => name === "1 / 7")?.left).toBeLessThan(-20);
  await finger.moveTo({ x: 262, y: 400 });
  await finger.up();
  await expect.poll(() => seenOn(page)).toMatchObject([{ name: "1 / 7", left: 0 }]);
  expect(await heardOn(page)).toEqual([]);
});

test("in a manga a finger that goes to the right turns forward", async ({ page }) => {
  await openComic(page, { isManga: true });
  const finger = await createFinger(page);
  await finger.down({ x: 60, y: 400 });
  await finger.moveTo({ x: 350, y: 400 });
  await finger.up();
  await expect.poll(() => namesOn(page)).toEqual(["2 / 7"]);
});

test("two fingers make the page larger and smaller, and are no tap", async ({ page }) => {
  await openComic(page);
  const session = await page.context().newCDPSession(page);
  const pinch = (scaleFactor: number) =>
    session.send("Input.synthesizePinchGesture", { x: 200, y: 400, scaleFactor });
  await pinch(2);
  const [larger] = await seenOn(page);
  expect(larger?.width).toBeGreaterThan(600);
  expect(await page.evaluate(() => window.visualViewport?.scale)).toBe(1); // it is the page of the comic that grows, and not ours
  await pinch(0.2);
  expect(await seenOn(page)).toMatchObject([{ width: 400, left: 0 }]);
  expect(await heardOn(page)).toEqual([]);
});

test("the wheel with Ctrl makes the page larger, and without it moves a larger one", async ({
  page,
}) => {
  await openComic(page);
  await page.mouse.move(200, 400);
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -100);
  await page.keyboard.up("Control");
  await expect.poll(async () => (await seenOn(page))[0]?.width).toBeGreaterThan(900);
  const before = (await seenOn(page))[0]?.top ?? 0;
  await page.mouse.wheel(0, 60);
  await expect.poll(async () => (await seenOn(page))[0]?.top).toBe(before - 60);
});

test.describe("as wide as the window", () => {
  test.use({ viewport: { width: 800, height: 600 } });

  test("a turn goes down on the page first, and back up again", async ({ page }) => {
    await openComic(page, {}, { fit: "width" });
    // 800 wide and so 1200 high, in a window of 600.
    expect(await seenOn(page)).toMatchObject([{ name: "1 / 7", left: 0, top: 0, width: 800 }]);
    expect(await turnOn(page, "forward")).toEqual(["1 of 7"]);
    expect(await seenOn(page)).toMatchObject([{ name: "1 / 7", top: -528 }]);
    expect(await turnOn(page, "forward")).toEqual(["1 of 7"]);
    expect(await seenOn(page)).toMatchObject([{ name: "1 / 7", top: -600 }]);
    expect(await turnOn(page, "forward")).toEqual(["2 of 7"]);
    expect(await seenOn(page)).toMatchObject([{ name: "2 / 7", top: 0 }]);
    // Who comes back sees the end of the page before.
    await turnOn(page, "back");
    expect(await seenOn(page)).toMatchObject([{ name: "1 / 7", top: -600 }]);
  });

  test("the end is where the last page ends", async ({ page }) => {
    await openComic(page, { pageCount: 1 }, { fit: "width" });
    expect(await turnOn(page, "forward", 2)).toEqual(["1 of 1", "1 of 1, the end"]);
  });

  test("a finger that pushes the page aside turns it at once", async ({ page }) => {
    await openComic(page, {}, { fit: "width", slideMs: 100 });
    const finger = await createFinger(page);
    await finger.down({ x: 700, y: 300 });
    await finger.moveTo({ x: 200, y: 300 });
    await finger.up();
    await expect.poll(() => seenOn(page)).toMatchObject([{ name: "2 / 7", left: 0, top: 0 }]);
  });

  test("a finger moves the page up and down", async ({ page }) => {
    await openComic(page, {}, { fit: "width" });
    const finger = await createFinger(page);
    await finger.down({ x: 400, y: 500 });
    await finger.moveTo({ x: 410, y: 300 });
    await finger.up();
    expect((await seenOn(page))[0]?.top).toBeLessThan(-150);
    expect(await heardOn(page)).toEqual([]);
  });
});
