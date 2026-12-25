// A finger or a mouse that is dragged over the page, and two fingers that zoom it. Only `turn` moves the place. It has to be so
// in the frame, and on the veil that lies over a frame which hears nothing (packages/engines/src/pages/veil.ts).
//
// All of them are moved by the DevTools protocol. Playwright has no moving finger, and while a mouse button is down it runs a script in
// every frame, which ours refuses: `page.mouse.move` would wait for ever.
import type { CDPSession, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { deafen } from "./both-frames.ts";
import { numbered, showChapter } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

test.use({ hasTouch: true, viewport: { width: 412, height: 915 } });

/** Where fingers move, and whether the frame there hears nothing. */
const PLACES = [
  ["over the page", false],
  ["over a frame that hears nothing", true],
] as const;

/** Shows a long chapter, and returns the words of its first page. */
async function open(page: Page, isDeaf = false): Promise<readonly string[]> {
  await openPage(page, { hasPolicy: true });
  if (isDeaf) await deafen(page);
  await showChapter(page, numbered(6_000));
  return shownWords(page);
}

const shownWords = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() => window.bookPages.shownWords());

const connect = (page: Page): Promise<CDPSession> => page.context().newCDPSession(page);

/** Down over the text, to the lower right corner. */
const ACROSS_THE_PAGE = [
  { x: 300, y: 700 },
  { x: 410, y: 850 },
];

/** Drags a pressed mouse from 150, 400 over some points, and stays at the last one. */
async function dragMouse(
  page: Page,
  path: readonly { readonly x: number; readonly y: number }[] = ACROSS_THE_PAGE,
): Promise<{ readonly release: () => Promise<unknown> }> {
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
  for (const { x, y } of path) await send("mouseMoved", x, y);
  const { x, y } = path.at(-1) ?? { x: 150, y: 400 };
  return { release: () => send("mouseReleased", x, y) };
}

for (const [place, isDeaf] of PLACES) {
  test(`a finger that is dragged ${place} moves nothing`, async ({ page }) => {
    const before = await open(page, isDeaf);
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

  test(`two fingers zoom in ${place}, and a tap then has the right place`, async ({ page }) => {
    await open(page, isDeaf);
    const fingers = await connect(page);
    await fingers.send("Input.synthesizePinchGesture", { x: 200, y: 400, scaleFactor: 2 });
    const { scale, offsetLeft } = await page.evaluate(() => {
      const { scale = 1, offsetLeft = 0 } = window.visualViewport ?? {};
      return { scale, offsetLeft };
    });
    expect(scale).toBeGreaterThan(1.5);
    expect(await page.evaluate(() => window.bookPages.heard)).toEqual([]);
    await page.touchscreen.tap(100, 400);
    const heard = () => page.evaluate(() => window.bookPages.heard);
    await expect.poll(heard).toHaveLength(1);
    // The protocol counts the pixels of the page, zoomed or not. A finger is no exact point, so a hundredth may be missing.
    const across = Number((await heard())[0]?.replace("tap ", ""));
    expect(Math.abs(across - (offsetLeft + 100) / 412)).toBeLessThan(0.02);
  });
}

test("a mouse that selects text beyond the page turns nothing", async ({ page }) => {
  const before = await open(page);
  const { release } = await dragMouse(page);
  const isSelected = () =>
    page.evaluate(() => window.bookPages.shownPage().getSelection()?.type === "Range");
  await expect.poll(isSelected).toBe(true);
  await page.waitForTimeout(1_000); // longer than the engine waits before it turns by itself
  await release();
  expect(await shownWords(page)).toEqual(before);
});

for (const [far, path, answer] of [
  ["across the page", ACROSS_THE_PAGE, "nothing is selected"],
  ["a little to the side", [{ x: 170, y: 400 }], "nothing is selected"],
  ["a little down", [{ x: 150, y: 420 }], `tap ${(300 / 412).toFixed(2)}`],
] as const) {
  test(`a mouse that is dragged ${far} over a frame that hears nothing is no tap`, async ({
    page,
  }) => {
    const before = await open(page, true);
    const { release } = await dragMouse(page, path);
    await release();
    // What was selected on the way is put down by this click. Where nothing was, it is a tap, and one told too late would
    // stand before it.
    await page.mouse.click(300, 400);
    const heard = () => page.evaluate(() => window.bookPages.heard);
    await expect.poll(async () => (await heard()).at(-1)).toBe(answer);
    const taps = (await heard()).filter((what) => what.startsWith("tap"));
    expect(taps).toEqual(answer.startsWith("tap") ? [answer] : []);
    expect(await shownWords(page)).toEqual(before);
  });
}

test("a mouse that is dragged from a frame that hears nothing to a text of the app selects none of it", async ({
  page,
}) => {
  await open(page, true);
  await page.evaluate(() => {
    document.querySelector("main")?.style.setProperty("height", "500px");
    document.body.append("A text of the app, below the book. ".repeat(100));
  });
  const { release } = await dragMouse(page);
  await release();
  // Its words would not do: Chromium gives none for a selection that begins inside the paginator.
  expect(await page.evaluate(() => document.getSelection()?.type)).not.toBe("Range");
});
