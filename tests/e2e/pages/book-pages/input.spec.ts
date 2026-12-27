// What the reader does with his hands reaches the app, although the frame may run no script. The tests in the loop run twice: in
// the frame as this browser has it, and in one in which no listener of ours is called, as in Safari (WebKit bug 218086). The app
// has to hear the same from both. The three below the loop are about the difference between the two. A spec asks our page what
// arrived and the book what it looks like, and listens in the frame only to ask whether it is deaf. The browser itself taps and
// presses, but for the one tap that comes without a finger or a mouse.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { BOTH_FRAMES, deafen } from "./both-frames.ts";
import { chapterOf, showChapter } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

const CHAPTER = `<html xmlns="http://www.w3.org/1999/xhtml" lang="en"><body>
<p id="text">Once there was a sea, and it is there still, and no <span id="word">hedgehog</span> has ever counted its waves.</p>
<p><a id="link" href="https://hostile.invalid/link">A link to the outside</a></p>
<p>A town<a id="note" data-link="0-2s">[1]</a> in the north. <a id="place" data-link="1">The next chapter</a> says more.</p>
<details><summary id="summary">A part that opens</summary><p>It is open.</p></details>
</body></html>`;

/** Every tap is a touch where the test says so, and a mouse elsewhere. */
test.use({ hasTouch: true });

test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

const heardOn = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() => window.bookPages.heard);

const pointOn = (page: Page, selector: string): Promise<{ x: number; y: number }> =>
  page.evaluate((wanted) => window.bookPages.pointOn(wanted), selector);

/** Returns what is told of a tap at this point: where it was, across the window. */
async function tapAt(page: Page, x: number): Promise<string> {
  const width = await page.evaluate(() => document.documentElement.clientWidth);
  return `tap ${(x / width).toFixed(2)}`;
}

const isPartOpen = (page: Page): Promise<boolean | undefined> =>
  page.evaluate(() => window.bookPages.shownPage().querySelector("details")?.open);

/** Returns the name of the element of the book that has the focus. */
const focusedIn = (page: Page): Promise<string | undefined> =>
  page.evaluate(() => window.bookPages.shownPage().activeElement?.localName);

for (const [frame, isDeaf] of BOTH_FRAMES) {
  test.describe(`in ${frame}`, () => {
    test.beforeEach(async ({ page }) => {
      if (isDeaf) await deafen(page);
      await showChapter(page, CHAPTER);
    });

    test("a tap of a finger arrives, once, with its place across the window", async ({ page }) => {
      const { x, y } = await pointOn(page, "#text");
      await page.touchscreen.tap(x, y);
      await expect.poll(() => heardOn(page)).toEqual([await tapAt(page, x)]);
    });

    test("a tap that some other device plays, without a finger or a mouse, arrives too", async ({
      page,
    }) => {
      await page.evaluate(() => {
        window.bookPages.tapAt(300, 300);
      });
      expect(await heardOn(page)).toEqual([await tapAt(page, 300)]);
    });

    test("such a tap arrives after a press that ended without a click too", async ({ page }) => {
      await page.mouse.click(900, 400, { button: "right" });
      await page.evaluate(() => {
        window.bookPages.tapAt(300, 300);
      });
      expect(await heardOn(page)).toEqual([await tapAt(page, 300)]);
    });

    test("a click on the margin beside the text arrives too", async ({ page }) => {
      const { y } = await pointOn(page, "#text");
      await page.mouse.click(2, y);
      await expect.poll(() => heardOn(page)).toEqual([await tapAt(page, 2)]);
    });

    test("the place of a tap counts from the edge of the host, not of the window", async ({
      page,
    }) => {
      await page.evaluate(() => {
        const host = document.querySelector("main");
        if (host !== null) host.style.marginLeft = "200px";
      });
      const { x, y } = await pointOn(page, "#text");
      await page.mouse.click(x, y);
      const width = await page.evaluate(() => document.documentElement.clientWidth - 200);
      await expect.poll(() => heardOn(page)).toEqual([`tap ${((x - 200) / width).toFixed(2)}`]);
    });

    test("a tap on a link arrives as any other, and the page stays where it is", async ({
      page,
    }) => {
      const { x, y } = await pointOn(page, "#link");
      await page.touchscreen.tap(x, y);
      await expect.poll(() => heardOn(page)).toEqual([await tapAt(page, x)]);
      const text = await page.evaluate(() => window.bookPages.shownPage().body.textContent);
      expect(text).toContain("sea");
    });

    test("a tap on a link into the book tells the link, and is no tap on the page", async ({
      page,
    }) => {
      const place = await pointOn(page, "#place");
      await page.touchscreen.tap(place.x, place.y);
      await expect.poll(() => heardOn(page)).toEqual(["link 1, a place"]);
      const note = await pointOn(page, "#note");
      await page.touchscreen.tap(note.x, note.y);
      await expect
        .poll(() => heardOn(page))
        .toEqual(["link 1, a place", "link 0-2s, the mark of a note"]);
    });

    test("a finger that lands just beside the small mark of a note means the mark", async ({
      page,
    }) => {
      const { x } = await pointOn(page, "#note");
      const { bottom, right } = await page.evaluate(() => {
        const mark = window.bookPages.shownPage().querySelector("#note");
        const frame = window.bookPages.shownPage().defaultView?.frameElement;
        const { left = 0, top = 0 } = frame?.getBoundingClientRect() ?? {};
        const box = mark?.getBoundingClientRect();
        return { bottom: top + (box?.bottom ?? 0), right: left + (box?.right ?? 0) };
      });
      await page.touchscreen.tap(x, bottom + 8);
      await expect.poll(() => heardOn(page)).toEqual(["link 0-2s, the mark of a note"]);
      // Farther away it is a tap on the page, as beside any other word.
      await page.touchscreen.tap(right + 60, bottom + 8);
      await expect
        .poll(() => heardOn(page))
        .toEqual(["link 0-2s, the mark of a note", await tapAt(page, right + 60)]);
    });

    test("a tap that opens a part of the text is not told", async ({ page }) => {
      const { x, y } = await pointOn(page, "#summary");
      for (const isOpen of [true, false]) {
        await page.touchscreen.tap(x, y);
        await expect.poll(() => isPartOpen(page)).toBe(isOpen);
      }
      expect(await heardOn(page)).toEqual([]);
    });

    test("a tap opens a part of the text on a later page too", async ({ page }) => {
      const text = "<p>Words and more words, and words again.</p>".repeat(40);
      const part = "<details><summary>A part</summary>It is open.</details>";
      await showChapter(page, chapterOf(`${text}${part}`));
      const pageOfPart = await page.evaluate(async () => {
        while (!window.bookPages.shownWords().includes("part")) {
          await window.bookPages.turn("forward");
        }
        return document.querySelector("foliate-paginator")?.page;
      });
      expect(pageOfPart).toBeGreaterThan(1); // or the frame has not moved, and any sum would do
      const { x, y } = await pointOn(page, "summary");
      await page.mouse.click(x, y);
      await expect.poll(() => isPartOpen(page)).toBe(true);
      expect(await heardOn(page)).toEqual([]);
    });

    test("a tap on the margin does not reach the text of another page that lies under it", async ({
      page,
    }) => {
      // Nothing but parts that open, so that each point of the page before is one.
      const part = "<details><summary>A part that opens</summary>It is open.</details>";
      await showChapter(page, chapterOf(part.repeat(200)));
      await page.evaluate(() => window.bookPages.turn("forward"));
      const { left, right } = await page.evaluate(() => {
        const book = window.bookPages.shownPage();
        const { left: moved = 0 } = book.defaultView?.frameElement?.getBoundingClientRect() ?? {};
        const { left, right } = book.querySelector("summary")?.getBoundingClientRect() ?? {};
        return { left: moved + (left ?? 0), right: moved + (right ?? 0) };
      });
      expect(left).toBeLessThan(0);
      expect(right).toBeGreaterThan(20); // or the test would look beside it
      await page.mouse.click(right - 10, 300);
      await expect.poll(() => heardOn(page)).toEqual([await tapAt(page, right - 10)]);
      const opened = await page.evaluate(
        () => window.bookPages.shownPage().querySelectorAll("details[open]").length,
      );
      expect(opened).toBe(0);
    });

    test("a key arrives as soon as the book is open", async ({ page }) => {
      await page.keyboard.press("ArrowRight");
      await expect.poll(() => heardOn(page)).toEqual(["key ArrowRight"]);
    });

    test("a key after a tap arrives, and who takes it keeps it from the browser", async ({
      page,
    }) => {
      const { x, y } = await pointOn(page, "#text");
      await page.touchscreen.tap(x, y);
      await page.keyboard.press("ArrowRight");
      const heard = [await tapAt(page, x), "key ArrowRight"];
      await expect.poll(() => heardOn(page)).toEqual(heard);
      await page.keyboard.press("Tab"); // the page of this test takes every key
      await expect.poll(() => heardOn(page)).toEqual([...heard, "key Tab"]);
      expect(await focusedIn(page)).toBe("body");
    });

    test("a key goes on with the keys that are held", async ({ page }) => {
      const { x, y } = await pointOn(page, "#text");
      await page.mouse.click(x, y);
      await page.keyboard.press("Control+ArrowRight");
      await expect.poll(() => heardOn(page)).toContain("key Control+ArrowRight");
    });

    test("Space and Enter arrive when no part of the text has the focus", async ({ page }) => {
      const { x, y } = await pointOn(page, "#text");
      await page.mouse.click(x, y);
      await page.keyboard.press("Space");
      await page.keyboard.press("Enter");
      const heard = [await tapAt(page, x), "key Space", "key Enter"];
      await expect.poll(() => heardOn(page)).toEqual(heard);
    });

    test("a key that opens a part of the text is not told", async ({ page }) => {
      await page.evaluate(() => {
        window.bookPages.shownPage().querySelector("summary")?.focus();
      });
      await page.keyboard.press("Enter");
      await expect.poll(() => isPartOpen(page)).toBe(true);
      await page.keyboard.press("Space");
      await expect.poll(() => isPartOpen(page)).toBe(false);
      expect(await heardOn(page)).toEqual([]);
    });
  });
}

test("our page lies over a frame that hears nothing, and only over such a one", async ({
  page,
}) => {
  const look = () =>
    page.evaluate(() => {
      const { hearsUs, touchedAt } = window.bookPages;
      const { ariaHidden, role, tabIndex, ownerDocument, textContent } = touchedAt(
        500,
        300,
      ) as HTMLElement; // because no point of these pages is a drawing
      const isVeil = ownerDocument === document;
      return { hears: hearsUs(), isVeil, ariaHidden, role, tabIndex, textContent };
    });
  await showChapter(page, CHAPTER);
  // Every browser says by itself which of the two it is.
  const { hears, isVeil } = await look();
  expect(isVeil).toBe(!hears);

  await deafen(page);
  await showChapter(page, CHAPTER);
  const nothing = { ariaHidden: "true", role: null, tabIndex: -1, textContent: "" };
  expect(await look()).toEqual({ hears: false, isVeil: true, ...nothing });
});

test("a selected word can be found, and selecting it is no tap", async ({ page }) => {
  await showChapter(page, CHAPTER);
  const { x, y } = await pointOn(page, "#word");
  await page.mouse.dblclick(x, y);
  const selected = await page.evaluate(() =>
    window.bookPages.shownPage().getSelection()?.toString().trim(),
  );
  expect(selected).toBe("hedgehog");
  // The first click of the two is told: nobody knows yet that another one follows. The second selects, and is not.
  expect(await heardOn(page)).toEqual([await tapAt(page, x)]);
});

/** Lets the pointer through the frame to what is under it, as before a new chapter is in its place, or stops it there again. */
const letThrough = (page: Page, isOpen: boolean): Promise<void> =>
  page.evaluate((open) => {
    const frame = window.bookPages.shownPage().defaultView?.frameElement as HTMLElement; // because it is an <iframe>
    frame.style.pointerEvents = open ? "none" : "";
  }, isOpen);

test("a press that began before the chapter was in its place is a tap, once", async ({ page }) => {
  await showChapter(page, CHAPTER);
  const { x, y } = await pointOn(page, "#text");
  await page.mouse.move(x, y);
  await letThrough(page, true);
  await page.mouse.down();
  await letThrough(page, false);
  await page.mouse.up();
  await expect.poll(() => heardOn(page)).toEqual([await tapAt(page, x)]);
  await page.mouse.click(x, y);
  await expect.poll(() => heardOn(page)).toHaveLength(2);
});

test("a press beside the chapter that is drawn far into it is no tap", async ({ page }) => {
  await showChapter(page, CHAPTER);
  const { x, y } = await pointOn(page, "#text");
  await page.mouse.move(x, y);
  await letThrough(page, true);
  await page.mouse.down();
  await letThrough(page, false);
  await page.mouse.move(x + 40, y);
  await page.mouse.up();
  await page.keyboard.press("ArrowRight"); // which arrives after anything that the release has told
  await expect.poll(() => heardOn(page)).toEqual(["key ArrowRight"]);
});

test("Tab stops in the book only where something answers a key", async ({ page }) => {
  const tabIndexOfFrame = () =>
    page.evaluate(() => {
      const frame = window.bookPages.shownPage().defaultView?.frameElement;
      return (frame as HTMLElement | null | undefined)?.tabIndex; // because it is an <iframe>
    });
  await showChapter(page, CHAPTER);
  expect(await tabIndexOfFrame()).toBe(0);
  await showChapter(page, CHAPTER.replace(/<details>.*<\/details>/, ""));
  expect(await tabIndexOfFrame()).toBe(-1);
});

test("a key in a part of the text that has the focus goes on from the host", async ({ page }) => {
  await showChapter(page, CHAPTER);
  await page.evaluate(() => {
    window.bookPages.shownPage().querySelector("summary")?.focus();
  });
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => heardOn(page)).toEqual(["key ArrowRight"]);
});
