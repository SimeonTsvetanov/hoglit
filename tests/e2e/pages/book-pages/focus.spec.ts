// An element of the book that gets the focus brings its page. The browser moves the pages by itself then, and only as far as it
// has to; the engine puts that right. Who moves them on is not led back. The focus is given by a script and not with Tab,
// because the page of these tests takes every key.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { BOTH_FRAMES, deafen } from "./both-frames.ts";
import { chapterOf, showChapter } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

const PART = "<details><summary>A part</summary>It is open.</details>";
const TEXT = "<p>Words and more words, and words again.</p>".repeat(200);

/** Longer than a browser takes to tell of a movement of the pages, and the engine to answer it. */
const MOVED = 200;

const focusPart = (page: Page): Promise<void> =>
  page.evaluate(() => {
    window.bookPages.shownPage().querySelector("summary")?.focus();
  });

const isPartShown = (page: Page): Promise<boolean> =>
  page.evaluate(() => window.bookPages.shownWords().includes("part"));

/** Returns how far the pages stand from a whole one: 0.5 when two halves are shown. */
const readHalfTurned = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const moved = window.bookPages.countPagesMoved();
    return Math.abs(moved - Math.round(moved));
  });

/** Moves the pages as a screen reader does, past the engine, and returns the page that is shown a moment later. */
async function movePast(page: Page, pages: number): Promise<number> {
  await page.evaluate((count) => {
    window.bookPages.movePages(count);
  }, pages);
  await page.waitForTimeout(MOVED);
  return page.evaluate(() => document.querySelector("foliate-paginator")?.page ?? 0);
}

/**
 * Shows a part at the end of a long text, with two pages side by side: a browser that moves as little as it has to would show
 * the end of one pair and the beginning of the next.
 */
async function showPartAtEnd(page: Page): Promise<void> {
  const files = { "a.xhtml": Buffer.from(chapterOf(`${TEXT}${PART}`)).toString("base64") };
  await page.evaluate((opening) => window.bookPages.open(opening), {
    files,
    chapters: ["a.xhtml"],
    columnCount: 2,
  } as const);
}

test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

for (const [frame, isDeaf] of BOTH_FRAMES) {
  test.describe(`in ${frame}`, () => {
    test.beforeEach(async ({ page }) => {
      if (isDeaf) await deafen(page);
    });

    test("a part that gets the focus brings its page, and leaves no page half turned", async ({
      page,
    }) => {
      await showPartAtEnd(page);
      await focusPart(page);
      await expect.poll(() => isPartShown(page)).toBe(true);
      await expect.poll(() => readHalfTurned(page)).toBeLessThan(0.01);

      await page.evaluate(() => window.bookPages.turn("back"));
      await page.waitForTimeout(MOVED);
      expect(await isPartShown(page)).toBe(false);
    });

    test("a part that gets the focus just before a new layout brings its page too", async ({
      page,
    }) => {
      await showChapter(page, chapterOf(`${TEXT}${PART}`));
      await page.evaluate(() => {
        window.bookPages.shownPage().querySelector("summary")?.focus();
        document.querySelector("foliate-paginator")?.render(); // as when a picture or a font arrives at that moment
      });
      await expect.poll(() => isPartShown(page)).toBe(true);
    });

    test("who moves the pages by himself is not led back after a turn, whatever has the focus", async ({
      page,
    }) => {
      await showChapter(page, chapterOf(`${PART}${TEXT}`));
      const turnAndMove = async (): Promise<number> => {
        await page.evaluate(async () => {
          for (let count = 0; count < 3; count += 1) await window.bookPages.turn("forward");
        });
        return movePast(page, 1 / 4);
      };
      await focusPart(page);
      await page.waitForTimeout(MOVED);
      const inPart = await turnAndMove();
      expect(inPart).toBeGreaterThan(2);
      await page.evaluate(() => {
        window.focus(); // the focus goes back to our page
      });
      const inOurPage = await turnAndMove();
      expect(inOurPage).toBeGreaterThan(inPart);
      await page.evaluate(() => {
        const { activeElement, defaultView } = window.bookPages.shownPage();
        (activeElement as HTMLElement).blur(); // because it is no drawing
        defaultView?.focus(); // now the frame has it, and no element
      });
      expect(await turnAndMove()).toBeGreaterThan(inOurPage);
    });

    test("who moves the pages by himself gets past a part that keeps the focus", async ({
      page,
    }) => {
      await showChapter(page, chapterOf(`${PART}${TEXT}`));
      await focusPart(page);
      await page.waitForTimeout(MOVED);
      // A deaf frame may lead back once: that the focus was given is seen there only when the pages move.
      await movePast(page, 1);
      const second = await movePast(page, 1);
      expect(second).toBeGreaterThan(1);
      expect(await movePast(page, 1)).toBe(second + 1);
    });

    test("a part that gets the focus a second time brings its page again", async ({ page }) => {
      await showPartAtEnd(page);
      await focusPart(page);
      await expect.poll(() => isPartShown(page)).toBe(true);
      await page.waitForTimeout(MOVED);
      await page.evaluate(() => {
        window.bookPages.shownPage().querySelector("summary")?.blur();
      });
      await movePast(page, -2);
      expect(await isPartShown(page)).toBe(false);
      await focusPart(page);
      await expect.poll(() => isPartShown(page)).toBe(true);
      await expect.poll(() => readHalfTurned(page)).toBeLessThan(0.01);
    });
  });
}
