// A file that is dropped on an open book is added like any other. A frame would keep a drag over it to itself, so the pages
// pass it on. What the app hears is asked from `platform.files`, whose web body listens to the window here too.
import type { Page } from "@playwright/test";
import { dropFromOutside } from "../../support/outside-drag.ts";
import { expect, test } from "../../support/test.ts";
import { BOTH_FRAMES, deafen } from "./both-frames.ts";
import { numbered, showChapter } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

const HELD = "something is held over it";
const NOT_HELD = "nothing is held over it";

/** Two points on the text and one on the margin beside it. */
const TEXT = { x: 640, y: 200 };
const TEXT_BELOW = { x: 640, y: 500 };
const MARGIN = { x: 10, y: 300 };

test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

const heardOn = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() => window.bookPages.heard);

/** Shows a long text, and waits for files. */
async function open(page: Page, isDeaf: boolean): Promise<void> {
  if (isDeaf) await deafen(page);
  await page.evaluate(() => {
    window.bookPages.receiveFiles();
  });
  await showChapter(page, numbered(4_000));
}

/**
 * Moves a file over some points one after another, and lets it go over the last one, takes it out of the window or stays. The
 * events are played, because only Chromium can drag something real over a frame that runs no script.
 */
const drag = (
  page: Page,
  points: readonly { readonly x: number; readonly y: number }[],
  end: "drop" | "dragleave" | "dragover",
): Promise<void> =>
  page.evaluate(
    ([path, last]) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File(["I"], "walden.epub"));
      let over: Element | undefined;
      const send = (type: string, to: Element, relatedTarget?: Element): void => {
        const options = { bubbles: true, cancelable: true, composed: true, dataTransfer };
        // A browser names the other element only when both stand in the same page.
        const related = relatedTarget?.ownerDocument === to.ownerDocument ? relatedTarget : null;
        to.dispatchEvent(new DragEvent(type, { ...options, relatedTarget: related ?? null }));
      };
      for (const { x, y } of path) {
        const next = window.bookPages.touchedAt(x, y);
        if (next !== over) {
          send("dragenter", next, over);
          if (over !== undefined) send("dragleave", over, next);
          over = next;
        }
        send("dragover", next);
      }
      if (over !== undefined) send(last, over);
    },
    [points, end] as const,
  );

for (const [place, isDeaf] of BOTH_FRAMES) {
  test(`a file from the desktop that is dropped on ${place} arrives, and nothing is opened`, async ({
    page,
  }) => {
    await open(page, isDeaf);
    const { pathname } = new URL(import.meta.url);
    await dropFromOutside(page, { paths: [pathname] }, page.locator("main"));
    await expect
      .poll(() => heardOn(page))
      .toEqual([HELD, NOT_HELD, expect.stringMatching(/^dropped .*dragging\.spec\.ts$/)]);
    expect(new URL(page.url()).pathname).toBe("/book-pages/");
    expect(page.context().pages()).toHaveLength(1);
  });

  test(`a file that is moved over the text of ${place} is held until it is dropped`, async ({
    page,
  }) => {
    await open(page, isDeaf);
    await drag(page, [TEXT, TEXT_BELOW, TEXT], "drop");
    expect(await heardOn(page)).toEqual([HELD, NOT_HELD, "dropped walden.epub"]);
  });

  test(`a file that leaves ${place} is held over the margin too, and not outside`, async ({
    page,
  }) => {
    await open(page, isDeaf);
    await drag(page, [TEXT, MARGIN], "dragover");
    expect((await heardOn(page)).at(-1)).toBe(HELD);
    await drag(page, [TEXT], "dragleave");
    expect((await heardOn(page)).at(-1)).toBe(NOT_HELD);
  });
}
