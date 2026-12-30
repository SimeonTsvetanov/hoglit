// The small magnifying glasses on the pictures of the text: which pictures have one, and what a press on it tells.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { BOTH_FRAMES, deafen } from "./both-frames.ts";
import { chapterOf, dotFiles, showChapter, wordsFrom } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

test.use({ viewport: { width: 412, height: 915 }, hasTouch: true });
test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

/** A glass as a finger, a key and a screen reader find it. */
interface SeenGlass {
  readonly x: number;
  readonly y: number;
  readonly says: string | null;
  readonly isReached: boolean;
}

const listGlasses = (page: Page): Promise<readonly SeenGlass[]> =>
  page.evaluate(() => {
    const around = window.bookPages.shownPage().defaultView?.frameElement?.parentNode;
    return Array.from(around?.querySelectorAll<HTMLElement>("[data-glass]") ?? [], (glass) => {
      const { x, y, width, height } = glass.getBoundingClientRect();
      const isReached = glass.tabIndex === 0 && glass.ariaHidden === null;
      return { x: x + width / 2, y: y + height / 2, says: glass.ariaLabel, isReached };
    });
  });

const chapterWith = (between: number): string =>
  chapterOf(
    `<p>${wordsFrom(0, 20)}</p><div><img src="dot-0.svg" alt="A dot"/></div>` +
      `<p>${wordsFrom(20, between)}<img src="dot-1.svg" alt="A sign" width="30" height="20"/></p>` +
      `<div><img src="dot-2.svg" alt=""/></div>`,
  );

for (const [frame, isDeaf] of BOTH_FRAMES) {
  test(`in ${frame} a press on a glass tells its picture, and is no tap`, async ({ page }) => {
    if (isDeaf) await deafen(page);
    await showChapter(page, chapterWith(20), dotFiles(3));
    await expect.poll(async () => (await listGlasses(page)).length).toBe(2);
    const [first] = await listGlasses(page);
    if (first === undefined) throw new Error("There is no glass.");
    await page.touchscreen.tap(first.x, first.y);
    await expect.poll(() => page.evaluate(() => window.bookPages.heard)).toEqual(["picture A dot"]);
  });
}

test("a glass lies on the corner of each large picture, and says which it is", async ({ page }) => {
  await showChapter(page, chapterWith(20), dotFiles(3));
  await expect.poll(async () => (await listGlasses(page)).length).toBe(2);
  const [first, second] = await listGlasses(page);
  expect([first?.says, second?.says]).toEqual(["Look closer: A dot", "Look closer"]);
  const corner = await page.evaluate(() => {
    const shown = window.bookPages.shownPage();
    const around = shown.defaultView?.frameElement?.getBoundingClientRect();
    const box = shown.querySelector("img")?.getBoundingClientRect();
    return {
      right: (around?.left ?? 0) + (box?.right ?? 0),
      top: (around?.top ?? 0) + (box?.top ?? 0),
    };
  });
  expect(first?.x).toBeCloseTo(corner.right - 22, 0);
  expect(first?.y).toBeCloseTo(corner.top + 22, 0);
});

test("a key reaches only the glasses of the page that is shown", async ({ page }) => {
  await showChapter(page, chapterWith(400), dotFiles(3));
  const reached = async (): Promise<readonly string[]> =>
    (await listGlasses(page)).filter(({ isReached }) => isReached).map(({ says }) => says ?? "");
  await expect.poll(reached).toEqual(["Look closer: A dot"]);
  while (!(await page.evaluate(() => window.bookPages.turn("forward"))));
  await expect.poll(reached).toEqual(["Look closer"]);
});

test("a tap on the picture itself opens it, one beside it turns the page, and a small sign has none", async ({
  page,
}) => {
  await showChapter(page, chapterWith(20), dotFiles(3));
  await expect.poll(async () => (await listGlasses(page)).length).toBe(2);
  const [first] = await listGlasses(page);
  const { x, y } = first ?? { x: 0, y: 0 };
  await page.touchscreen.tap(x - 200, y + 60);
  const heard = () => page.evaluate(() => window.bookPages.heard);
  await expect.poll(heard).toEqual(["picture A dot"]);
  const sign = await page.evaluate(() => window.bookPages.pointOn('img[alt="A sign"]'));
  await page.touchscreen.tap(sign.x, sign.y);
  await expect.poll(heard).toHaveLength(2);
  expect((await heard())[1]).toMatch(/^tap /);
});

test("on a picture that fills the page a tap at the edge still turns it", async ({ page }) => {
  const tall = `<div><img src="dot-0.svg" alt="A cover" width="500" height="1050"/></div>`;
  await showChapter(page, chapterOf(tall), dotFiles(1));
  await expect.poll(async () => (await listGlasses(page)).length).toBe(1);
  const heard = () => page.evaluate(() => window.bookPages.heard);
  await page.touchscreen.tap(350, 500);
  await expect.poll(heard).toHaveLength(1);
  expect((await heard())[0]).toMatch(/^tap /);
  await page.touchscreen.tap(206, 500);
  await expect.poll(heard).toHaveLength(2);
  expect((await heard())[1]).toBe("picture A cover");
});
