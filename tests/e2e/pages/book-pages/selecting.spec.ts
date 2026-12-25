// What a reader selects on a page is told with its places, and a tap then does not turn. Each test runs in the frame of this
// browser and in one that hears nothing, as in Safari, where our own gestures stand in for those of the browser.
import type { Page } from "@playwright/test";
import { dragMouse } from "../../support/drag-mouse.ts";
import { expect, test } from "../../support/test.ts";
import { BOTH_FRAMES, deafen } from "./both-frames.ts";
import { showChapter } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

const CHAPTER = `<html xmlns="http://www.w3.org/1999/xhtml" lang="en"><body>
<p>Once there was a <b id="first">sea</b>, and it is there <b id="last">still</b>, and no hedgehog has counted its waves.</p>
<p id="below">Every evening the boat comes home.</p>
</body></html>`;
const WORDS = "sea, and it is there still";

test.use({ hasTouch: true });

test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

const heardOn = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() => window.bookPages.heard);

/** Returns a point near one side of an element of the book. */
const sideOf = (page: Page, selector: string, side: "left" | "right" | "middle") =>
  page.evaluate(
    ([wanted, which]) => {
      const { x, y } = window.bookPages.pointOn(wanted);
      const box = window.bookPages.shownPage().querySelector(wanted)?.getBoundingClientRect();
      const half = (box?.width ?? 0) / 2;
      return { x: x + { left: -half + 1, middle: 0, right: half - 1 }[which], y };
    },
    [selector, side] as const,
  );

/** Drags the mouse over the text from the first bold word to the end of the last one. */
async function dragOverText(page: Page): Promise<void> {
  const from = await sideOf(page, "#first", "left");
  const to = await sideOf(page, "#last", "right");
  await dragMouse(page, [from, to]);
}

for (const [frame, isDeaf] of BOTH_FRAMES) {
  test.describe(`in ${frame}`, () => {
    test.beforeEach(async ({ page }) => {
      if (isDeaf) await deafen(page);
      await showChapter(page, CHAPTER);
    });

    test("a text over which the mouse is dragged is told once, with its words", async ({
      page,
    }) => {
      await dragOverText(page);
      await expect.poll(() => heardOn(page)).toEqual([`selected ${WORDS}`]);
    });

    test("the tap after it ends the selection, and only the next one is a tap", async ({
      page,
    }) => {
      await dragOverText(page);
      await expect.poll(() => heardOn(page)).toHaveLength(1);
      const { x, y } = await sideOf(page, "#below", "middle");
      await page.mouse.click(x, y);
      await expect.poll(() => heardOn(page)).toEqual([`selected ${WORDS}`, "nothing is selected"]);
      await page.mouse.click(x, y);
      await expect.poll(() => heardOn(page)).toHaveLength(3);
    });

    test("a tap on the margin ends it too", async ({ page }) => {
      await dragOverText(page);
      await expect.poll(() => heardOn(page)).toHaveLength(1);
      await page.mouse.click(2, 300);
      await expect.poll(() => heardOn(page)).toEqual([`selected ${WORDS}`, "nothing is selected"]);
    });

    test("two clicks on a word select it", async ({ page }) => {
      const { x, y } = await sideOf(page, "#last", "middle");
      await page.mouse.dblclick(x, y);
      await expect.poll(async () => (await heardOn(page)).at(-1)).toBe("selected still");
    });

    test("a tap on a mark tells its id, and one beside it is a tap", async ({ page }) => {
      await dragOverText(page);
      await expect.poll(() => heardOn(page)).toHaveLength(1);
      await page.evaluate(() => {
        const { openedPages, selected } = window.bookPages;
        const { from, to } = selected() ?? {};
        if (from === undefined || to === undefined) throw new Error("Nothing was selected.");
        openedPages().deselect();
        openedPages().mark([{ id: "n1", tone: "yellow", from, to }]);
        window.bookPages.heard.length = 0;
      });
      const on = await sideOf(page, "#last", "middle");
      await page.touchscreen.tap(on.x, on.y);
      await expect.poll(() => heardOn(page)).toEqual(["mark n1"]);
      const beside = await sideOf(page, "#below", "middle");
      await page.touchscreen.tap(beside.x, beside.y);
      await expect.poll(async () => (await heardOn(page)).at(-1)).toMatch(/^tap /);
    });

    test("a turn leaves the selection behind", async ({ page }) => {
      await dragOverText(page);
      await expect.poll(() => heardOn(page)).toHaveLength(1);
      await page.evaluate(() => window.bookPages.turn("forward"));
      expect(await heardOn(page)).toEqual([`selected ${WORDS}`, "nothing is selected"]);
    });
  });
}

test("in a frame that hears nothing a finger that holds a word selects it, and goes on over others", async ({
  page,
}) => {
  await deafen(page);
  await showChapter(page, CHAPTER);
  const session = await page.context().newCDPSession(page);
  const touch = async (
    type: "touchStart" | "touchMove" | "touchEnd",
    at?: { x: number; y: number },
  ): Promise<void> => {
    await session.send("Input.dispatchTouchEvent", { type, touchPoints: at ? [at] : [] });
  };
  await touch("touchStart", await sideOf(page, "#first", "middle"));
  await expect
    .poll(() => page.evaluate(() => String(window.bookPages.shownPage().getSelection())))
    .toBe("sea");
  await touch("touchMove", await sideOf(page, "#last", "right"));
  await touch("touchEnd");
  await expect.poll(() => heardOn(page)).toEqual([`selected ${WORDS}`]);
});
