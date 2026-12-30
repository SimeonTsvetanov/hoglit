// A picture of a book, looked at closely in the app as it ships: the hedgehog leads there with its monocle, fingers make it larger,
// and there are four ways back to the page.
import type { Locator, Page } from "@playwright/test";
import { pick } from "../support/given-files.ts";
import {
  passFirstRunByHand,
  readShownWords,
  shelfOf,
  waitOutDoubleTap,
  waitUntilTapsCount,
} from "../support/open-book.ts";
import {
  findGlass,
  openFirstPicture,
  PICTURE_BOOK,
  PICTURE_BOOK_TITLE,
  PICTURE_SAYS,
} from "../support/picture-book.ts";
import { expect, test } from "../support/test.ts";

test.use({ viewport: { width: 390, height: 780 }, hasTouch: true });

const screenOn = (page: Page): Locator => page.locator('[data-screen="alert.picture"]');
const pictureOn = (page: Page): Locator => screenOn(page).getByRole("img", { name: PICTURE_SAYS });

/** Returns how wide the picture is seen now. */
async function widthOf(page: Page): Promise<number> {
  return pictureOn(page).evaluate((picture) => picture.getBoundingClientRect().width);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await passFirstRunByHand(page);
  await pick(page, [PICTURE_BOOK]);
  await shelfOf(page).getByRole("button", { name: PICTURE_BOOK_TITLE }).first().click();
  await expect(page.locator(".flight")).toHaveCount(0);
  await waitUntilTapsCount(page);
});

test("the hedgehog leads through its monocle to the picture, and the page stays", async ({
  page,
}) => {
  const words = await readShownWords(page);
  const { x, y } = await findGlass(page);
  await page.mouse.click(x, y);
  await expect(screenOn(page).locator(".monocle[data-drawn]")).toBeVisible();
  await expect(pictureOn(page)).toBeInViewport({ ratio: 1 });
  await expect(screenOn(page).locator(".monocle")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(screenOn(page)).toHaveCount(0);
  expect(await readShownWords(page)).toBe(words);
});

test("two taps make the picture larger and whole again", async ({ page }) => {
  await openFirstPicture(page);
  await waitOutDoubleTap(page);
  const whole = await widthOf(page);
  const twoTaps = async (): Promise<void> => {
    await page.mouse.click(195, 390, { clickCount: 2 });
    await waitOutDoubleTap(page);
  };
  await twoTaps();
  expect(await widthOf(page)).toBeCloseTo(whole * 2.5, 0);
  await twoTaps();
  expect(await widthOf(page)).toBeCloseTo(whole, 0);
});

test("two fingers make the picture of a book larger", async ({ page }) => {
  await openFirstPicture(page);
  const whole = await widthOf(page);
  const browser = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", apart?: number) =>
    browser.send("Input.dispatchTouchEvent", {
      type,
      touchPoints:
        apart === undefined
          ? []
          : [-1, 1].map((side, id) => ({ id, x: 195 + side * (apart / 2), y: 390 })),
    });
  await touch("touchStart", 80);
  for (const apart of [100, 130, 160]) await touch("touchMove", apart);
  await touch("touchEnd");
  expect(await widthOf(page)).toBeGreaterThan(whole * 1.7);
  await expect(screenOn(page)).toBeVisible();
});

test("a tap on the picture itself opens it too", async ({ page }) => {
  const { x, y } = await findGlass(page);
  await page.mouse.click(x - 150, y + 60);
  await expect(pictureOn(page)).toBeInViewport({ ratio: 1 });
});

test("a larger picture is only moved, and never drawn anew when the hand rests", async ({
  page,
}) => {
  await openFirstPicture(page);
  await waitOutDoubleTap(page);
  await page.mouse.click(195, 390, { clickCount: 2 });
  await waitOutDoubleTap(page);
  const changes = await pictureOn(page).evaluateHandle((sheet) => {
    const seen: string[] = [];
    new MutationObserver((records) => {
      for (const { target, attributeName } of records) {
        if (target !== sheet) seen.push(`${target.nodeName} ${attributeName ?? "children"}`);
      }
      if (sheet.style.willChange !== "transform") seen.push("the sheet is laid down");
    }).observe(sheet, { attributes: true, childList: true, subtree: true });
    return seen;
  });
  for (const to of [230, 120, 260]) {
    await page.mouse.move(195, 390);
    await page.mouse.down();
    await page.mouse.move(to, 390, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(250); // longer than a hand rests on its way
  }
  expect([...new Set(await changes.jsonValue())].filter((one) => one !== "CANVAS style")).toEqual(
    [],
  );
});

const WAYS_BACK: readonly (readonly [name: string, go: (page: Page) => Promise<unknown>])[] = [
  ["the X", (page) => screenOn(page).getByRole("button", { name: "Close" }).click()],
  ["a tap beside the picture", (page) => page.mouse.click(195, 700)],
  ["Back", (page) => page.goBack()],
];
for (const [name, go] of WAYS_BACK) {
  test(`${name} closes the picture and not the book`, async ({ page }) => {
    await openFirstPicture(page);
    await waitOutDoubleTap(page);
    await go(page);
    await expect(screenOn(page)).toHaveCount(0);
    await expect(page.locator('[data-screen="full.reader"]')).toBeVisible();
  });
}

test("a reader who wants less motion sees the picture at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { x, y } = await findGlass(page);
  await page.mouse.click(x, y);
  await expect(pictureOn(page)).toBeVisible();
  await expect(screenOn(page).locator(".monocle")).toHaveCount(0);
});
