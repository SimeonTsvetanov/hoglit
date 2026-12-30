// A comic as one long roll of pages: the finger scrolls it, two make it larger, and far pages take no memory.
import type { CDPSession, Page } from "@playwright/test";
import { createRollFinger } from "../../support/roll-finger.ts";
import { expect, test } from "../../support/test.ts";
import { namesOn, openComic, seenOn, turnOn } from "./comics.ts";

// Each page is 400 wide and 600 high in this window, and 8 lie between two.
test.use({ hasTouch: true, viewport: { width: 400, height: 800 } });

const ROLL = { flow: "roll" } as const;

const heardOn = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() => [...window.fixedPages.heard]);
const lastHeard = async (page: Page): Promise<string | undefined> => (await heardOn(page)).at(-1);

/** Moves two fingers from one distance to another around the middle of the window. */
async function pinch(session: CDPSession, from: number, to: number): Promise<void> {
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", apart?: number) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints:
        apart === undefined
          ? []
          : [
              { x: 200, y: 400 - apart / 2, id: 0 },
              { x: 200, y: 400 + apart / 2, id: 1 },
            ],
    });
  await touch("touchStart", from);
  for (let step = 1; step <= 10; step += 1) {
    await touch("touchMove", from + ((to - from) * step) / 10);
  }
  await touch("touchEnd");
}

test("a finger scrolls through all pages to the end", async ({ page }) => {
  await openComic(page, { pageCount: 9 }, ROLL);
  expect((await seenOn(page))[0]).toMatchObject({ name: "1 / 9", top: 0, left: 0, width: 400 });
  const finger = await createRollFinger(page);
  const names = new Set(await namesOn(page));
  for (let push = 0; push < 14; push += 1) {
    await finger.push(500);
    await page.waitForTimeout(200);
    for (const name of await namesOn(page)) names.add(name);
  }
  expect([...names]).toEqual(Array.from({ length: 9 }, (_, index) => `${String(index + 1)} / 9`));
  expect(await lastHeard(page)).toBe("scrolled to 9, the end");
});

test("it opens at a page, turns by a window, and goes where it is sent", async ({ page }) => {
  await openComic(page, { pageCount: 9 }, { ...ROLL, page: 4 });
  await expect
    .poll(() => seenOn(page))
    .toMatchObject([{ name: "5 / 9", top: 0 }, { name: "6 / 9" }]);
  expect(await turnOn(page, "forward")).toEqual(["6 of 9"]);
  expect(await turnOn(page, "back")).toEqual(["5 of 9"]);
  await page.evaluate(() => window.fixedPages.goTo(1));
  await expect
    .poll(() => seenOn(page))
    .toMatchObject([{ name: "2 / 9", top: 0 }, { name: "3 / 9" }]);
});

test("two fingers make the pages larger where they are, and back", async ({ page }) => {
  await openComic(page, { pageCount: 9 }, { ...ROLL, page: 3 });
  const fingers = await page.context().newCDPSession(page);
  await pinch(fingers, 100, 200);
  await expect
    .poll(async () => (await seenOn(page))[0])
    .toMatchObject({ name: "4 / 9", width: 800 });
  const [larger] = await seenOn(page);
  // Two thirds down the page lay the middle of the fingers, and it still does.
  expect((400 - (larger?.top ?? 0)) / 1200).toBeCloseTo(2 / 3, 1);
  expect(larger?.left).toBe(-200);
  await pinch(fingers, 200, 50);
  await expect.poll(async () => (await seenOn(page))[0]).toMatchObject({ left: 0, width: 400 });
});

test("two taps do the same, and one is heard when no second one comes", async ({ page }) => {
  await openComic(page, {}, ROLL);
  await page.mouse.dblclick(200, 300);
  await expect.poll(async () => (await seenOn(page))[0]).toMatchObject({ width: 1000 });
  await page.mouse.dblclick(200, 300);
  await expect.poll(async () => (await seenOn(page))[0]).toMatchObject({ width: 400, top: 0 });
  expect(await heardOn(page)).toEqual([]);
  await page.waitForTimeout(350);
  await page.mouse.click(200, 300);
  await expect.poll(() => heardOn(page)).toEqual(["tap 0.5"]);
});

test("another window and the other way keep the page", async ({ page }) => {
  await openComic(page, { pageCount: 9 }, { ...ROLL, page: 5 });
  await page.setViewportSize({ width: 800, height: 400 });
  await expect.poll(() => seenOn(page)).toMatchObject([{ name: "6 / 9", top: 0, width: 800 }]);
  await page.setViewportSize({ width: 400, height: 800 });
  await expect.poll(async () => (await seenOn(page))[0]).toMatchObject({ name: "6 / 9", top: 0 });
  await page.evaluate(() => window.fixedPages.wear({ flow: "pages" }));
  expect(await namesOn(page)).toEqual(["6 / 9"]);
  await page.evaluate(() => window.fixedPages.wear({ flow: "roll" }));
  expect((await namesOn(page))[0]).toBe("6 / 9");
});

test("pages that are far away give their pictures back, and a closed book all of them", async ({
  page,
}) => {
  await openComic(page, { pageCount: 60 }, ROLL);
  const finger = await createRollFinger(page);
  for (let time = 0; time < 6; time += 1) await finger.flick("forward");
  await expect.poll(() => lastHeard(page)).toMatch(/^scrolled to \d\d/);
  const kept = await page.evaluate(() => window.fixedPages.addresses.size);
  expect(kept).toBeGreaterThan(2);
  expect(kept).toBeLessThan(20);
  await page.evaluate(() => {
    window.fixedPages.close();
  });
  expect(await page.evaluate(() => window.fixedPages.addresses.size)).toBe(0);
  expect(await page.evaluate(() => window.fixedPages.isEmpty())).toBe(true);
});

test("a damaged page leaves its number, and a file that is gone says so", async ({ page }) => {
  await openComic(page, { damaged: 2 }, { ...ROLL, page: 1 });
  expect(await page.evaluate(() => window.fixedPages.text())).toContain("2 / 7");
  await openComic(page, { pageCount: 40 }, ROLL);
  await page.evaluate(() => {
    window.fixedPages.setFileGone(true);
  });
  expect(await page.evaluate(() => window.fixedPages.tryToGo(30))).toBe("STORAGE_BLOCKED");
  expect((await namesOn(page))[0]).toBe("1 / 40");
});
