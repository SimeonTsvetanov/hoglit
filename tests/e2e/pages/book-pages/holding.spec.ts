// A finger selects as on every phone: it holds a word, and the word has a handle at each side at once. Each test runs in the
// frame of this browser and in one that hears nothing, as in Safari.
import type { Page } from "@playwright/test";
import { createFinger, holdAt } from "../../support/hold-finger.ts";
import { expect, test } from "../../support/test.ts";
import { BOTH_FRAMES, deafen } from "./both-frames.ts";
import { showChapter } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

const CHAPTER = `<html xmlns="http://www.w3.org/1999/xhtml" lang="en"><body>
<p>Once <b id="once">there</b> was a <b id="sea">sea</b>, and it is <b id="still">still</b> there, and no hedgehog has counted its waves.</p>
<p id="below">Every evening the <b id="boat">boat</b> comes <b id="last">home</b>.</p>
</body></html>`;

/** A drop hangs beside the letter that it means. */
const HALF_A_DROP = 11;

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 700 } });

test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

const heardOn = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() => window.bookPages.heard);
const lastHeard = async (page: Page): Promise<string | undefined> => (await heardOn(page)).at(-1);

const middleOf = (page: Page, selector: string) =>
  page.evaluate((wanted) => window.bookPages.pointOn(wanted), selector);

/** Returns the middle of the drop of each handle that is shown. */
const handlesOn = (page: Page) => page.evaluate(() => window.bookPages.handles());

/** Returns the middle of one handle. */
async function handleOf(page: Page, name: "from" | "to"): Promise<{ x: number; y: number }> {
  const handle = (await handlesOn(page))[name];
  if (handle === undefined) throw new Error(`There is no handle "${name}".`);
  return handle;
}

for (const [frame, isDeaf] of BOTH_FRAMES) {
  test.describe(frame, () => {
    test.beforeEach(async ({ page }) => {
      if (isDeaf) await deafen(page);
      await showChapter(page, CHAPTER);
    });

    test(`in ${frame} a word that is held has a handle at each side, and the browser selects nothing`, async ({
      page,
    }) => {
      const finger = await createFinger(page);
      const sea = await middleOf(page, "#sea");
      await holdAt(page, finger, sea);
      await expect.poll(() => heardOn(page)).toEqual(["selected sea"]);
      const { from, to } = await handlesOn(page);
      expect(from?.x).toBeLessThan(sea.x);
      expect(to?.x).toBeGreaterThan(sea.x);
      expect(from?.y).toBeGreaterThan(sea.y);
      const native = await page.evaluate(() => String(window.bookPages.shownPage().getSelection()));
      expect(native).toBe("");
      expect(await page.evaluate(() => window.bookPages.readMarked())).toBe("sea");
    });

    test(`in ${frame} a handle has more letters or fewer, to both sides and over lines`, async ({
      page,
    }) => {
      const finger = await createFinger(page);
      await holdAt(page, finger, await middleOf(page, "#sea"));
      await expect.poll(() => lastHeard(page)).toBe("selected sea");

      const below = await middleOf(page, "#boat");
      const to = await handleOf(page, "to");
      await finger.down(to);
      await finger.moveTo({ x: below.x + HALF_A_DROP, y: below.y + 20 });
      expect(await lastHeard(page)).toBe("nothing is selected"); // what lies over the page leaves while the hand is busy
      await finger.up();
      await expect.poll(() => lastHeard(page)).toMatch(/^selected sea, and .+ evening the b/);

      const once = await middleOf(page, "#once");
      const from = await handleOf(page, "from");
      await finger.down(from);
      await finger.moveTo({ x: from.x + once.x - (await middleOf(page, "#sea")).x, y: from.y });
      await finger.up();
      await expect.poll(() => lastHeard(page)).toMatch(/^selected \w+ was a sea, and/);
    });

    test(`in ${frame} a handle that is drawn past the other one changes its side`, async ({
      page,
    }) => {
      const finger = await createFinger(page);
      await holdAt(page, finger, await middleOf(page, "#still"));
      await expect.poll(() => lastHeard(page)).toBe("selected still");
      const from = await handleOf(page, "from");
      const there = await middleOf(page, "#boat");
      await finger.down(from);
      await finger.moveTo({ x: there.x - HALF_A_DROP, y: there.y + 20 });
      await finger.up();
      await expect.poll(() => lastHeard(page)).toMatch(/^selected there, and no .+ the b/);
    });

    test(`in ${frame} a finger that goes on without letting go takes whole words`, async ({
      page,
    }) => {
      const finger = await createFinger(page);
      await finger.down(await middleOf(page, "#sea"));
      await expect.poll(() => page.evaluate(() => window.bookPages.readMarked())).toBe("sea");
      await finger.moveTo(await middleOf(page, "#once"));
      await finger.up();
      await expect.poll(() => lastHeard(page)).toBe("selected there was a sea");
    });

    test(`in ${frame} a tap ends it, and the handles go`, async ({ page }) => {
      const finger = await createFinger(page);
      await holdAt(page, finger, await middleOf(page, "#sea"));
      await expect.poll(() => lastHeard(page)).toBe("selected sea");
      const { x, y } = await middleOf(page, "#last");
      await page.touchscreen.tap(x, y);
      await expect.poll(() => heardOn(page)).toEqual(["selected sea", "nothing is selected"]);
      expect(await handlesOn(page)).toEqual({});
      await page.touchscreen.tap(x, y);
      await expect.poll(() => lastHeard(page)).toMatch(/^tap /);
    });

    test(`in ${frame} a finger that holds no word is no tap`, async ({ page }) => {
      const finger = await createFinger(page);
      await holdAt(page, finger, { x: 200, y: 600 });
      const { x, y } = await middleOf(page, "#last");
      await page.touchscreen.tap(x, y);
      await expect.poll(() => heardOn(page)).toHaveLength(1);
    });

    test(`in ${frame} a turn and another size of the window end it`, async ({ page }) => {
      const finger = await createFinger(page);
      await holdAt(page, finger, await middleOf(page, "#sea"));
      await expect.poll(() => lastHeard(page)).toBe("selected sea");
      await page.setViewportSize({ width: 700, height: 390 });
      await expect.poll(() => lastHeard(page)).toBe("nothing is selected");
      expect(await handlesOn(page)).toEqual({});
      await holdAt(page, finger, await middleOf(page, "#sea"));
      await expect.poll(() => lastHeard(page)).toBe("selected sea");
      await page.evaluate(() => window.bookPages.turn("forward"));
      expect(await handlesOn(page)).toEqual({});
    });
  });
}
