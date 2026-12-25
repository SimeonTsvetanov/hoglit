// What moves between the shelf, a page and a sheet, and that nothing does for a reader who wants less motion.
import type { Page } from "@playwright/test";
import { shelfOf, waitOutDoubleTap } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import { openBook, openShelfWithBook, TITLE, turnForward, wordsOn } from "./open-book.ts";

test.use({ hasTouch: true, viewport: { width: 412, height: 915 } });

/**
 * Drags a finger across the page and lets it go. Playwright has no moving finger, so the DevTools protocol moves it.
 *
 * @returns How far the page went along.
 */
async function drag(page: Page, from: number, to: number): Promise<number> {
  const tools = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) =>
    tools.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x === undefined ? [] : [{ x, y: 450 }],
    });
  await touch("touchStart", from);
  for (let step = 1; step <= 6; step += 1) {
    await touch("touchMove", from + ((to - from) * step) / 6);
  }
  const shift = await page.evaluate(() => window.readerPage.pageShift());
  await touch("touchEnd");
  return shift;
}

test("a cover grows into the page, is gone soon after, and nothing moves while one reads", async ({
  page,
}) => {
  await openShelfWithBook(page);
  const cover = page.locator(".flight");
  await shelfOf(page).getByRole("button", { name: TITLE }).click();
  await expect(cover).toBeAttached();
  await expect(cover).toHaveCount(0);
  await expect.poll(() => wordsOn(page)).not.toBe("");
  await expect
    .poll(() =>
      page.evaluate(
        () => document.getAnimations().filter(({ playState }) => playState === "running").length,
      ),
    )
    .toBe(0);
});

test("the page goes along with a finger, and turns when that lets go far enough", async ({
  page,
}) => {
  await openShelfWithBook(page);
  await openBook(page);
  const first = await turnForward(page, 3);
  await waitOutDoubleTap(page);
  expect(await drag(page, 340, 120)).toBeLessThan(-100);
  await expect.poll(() => wordsOn(page)).not.toBe(first);
  await drag(page, 120, 340);
  await expect.poll(() => wordsOn(page)).toBe(first);
});

test("every page comes in from its side, also after the text has changed to the next piece", async ({
  page,
}) => {
  await openShelfWithBook(page);
  await openBook(page);
  await page.evaluate(() => {
    const { animate } = Element.prototype as {
      animate: (this: Element, ...given: unknown[]) => Animation;
    };
    Element.prototype.animate = function (this: Element, ...given) {
      const [frames] = given;
      const first = Array.isArray(frames) ? frames[0]?.["transform"] : undefined;
      document.body.dataset["movements"] =
        `${document.body.dataset["movements"] ?? ""}${String(first)} `;
      return animate.apply(this, given);
    };
  });
  const frame = page.frames().at(-1);
  if (frame === undefined || frame === page.mainFrame()) throw new Error("The book has no frame.");
  await frame.evaluate(() => (document.body.dataset["isFirst"] = "yes"));
  const isFirst = () => frame.evaluate(() => document.body.dataset["isFirst"] === "yes");
  while (await isFirst()) await turnForward(page, 1);
  await turnForward(page, 1);
  // Once each text after the first came from below, because its old body was asked which way it is read.
  await expect(page.locator("body")).toHaveAttribute(
    "data-movements",
    /^(translateX\([\d.]+px\) ){2,}$/,
  );
});

test("with less motion a turn, a cover and a sheet are there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openShelfWithBook(page);
  await page.evaluate(() => {
    const seen = new MutationObserver(() => {
      if (document.querySelector(".flight, .layers-leaving") !== null) document.title = "moved";
    });
    seen.observe(document.body, { childList: true, subtree: true });
    Element.prototype.animate = () => {
      throw new Error("Something moves, and nothing may.");
    };
  });
  const title = await page.title();
  await openBook(page);
  await turnForward(page, 2);
  await page.evaluate(() => {
    window.readerPage.openText();
  });
  const sheet = page.locator(".sheet-panel");
  await expect(sheet).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  expect(await page.title()).toBe(title);
});

test("a sheet rises to its place without a jump beyond it, and a pull downwards closes it", async ({
  page,
}) => {
  await openShelfWithBook(page);
  const tops = page.evaluate(
    () =>
      new Promise<readonly number[]>((resolve) => {
        const seen: number[] = [];
        const look = (): void => {
          const panel = document.querySelector(".sheet-panel");
          if (panel !== null) seen.push(Math.round(panel.getBoundingClientRect().top));
          const isDone = panel?.getAnimations().every(({ playState }) => playState === "finished");
          if (isDone && seen.length > 3) resolve(seen);
          else requestAnimationFrame(look);
        };
        look();
      }),
  );
  await shelfOf(page).getByRole("button", { name: "Menu" }).click();
  const seen = await tops;
  // Focus once scrolled the panel into sight while it was still below the edge: it stood too high and fell back.
  expect(Math.min(...seen)).toBe(seen.at(-1));
  const head = page.locator(".sheet-head");
  const box = await head.boundingBox();
  if (box === null) throw new Error("The sheet has no head.");
  await page.mouse.move(box.x + 40, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 40, box.y + 200, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator(".sheet-panel")).toHaveCount(0);
});

test("a sheet that is closed sinks, and takes no touch meanwhile", async ({ page }) => {
  await openShelfWithBook(page);
  await openBook(page);
  await page.evaluate(() => {
    window.readerPage.openText();
  });
  await expect(page.locator('[data-screen="sheet.text"] h1')).toBeFocused(); // before that no key belongs to the sheet
  // Waited for, because a key can overtake a script on its way to the page.
  await page.evaluate(() => {
    const seen = new MutationObserver(() => {
      const panel = document.querySelector(".layers-leaving .sheet-panel");
      if (panel !== null) document.body.dataset["sunkBy"] = getComputedStyle(panel).animationName;
    });
    seen.observe(document.body, { childList: true, subtree: true });
  });
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveAttribute("data-sunk-by", "sheet-sink");
  await expect(page.locator(".layers-leaving")).toHaveCount(0);
});
