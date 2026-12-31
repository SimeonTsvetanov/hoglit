// A book as one long roll, moved by the finger: nothing of it is lost, and the reader stays where he is whatever happens above him.
import type { Page } from "@playwright/test";
import { findGlass } from "../../support/picture-book.ts";
import { createRollFinger } from "../../support/roll-finger.ts";
import { expect, test } from "../../support/test.ts";
import { chapterOf, dotFiles, numbered, wordsFrom } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";
import { middleOnRoll, wordsInWindow } from "../../support/words-on-roll.ts";
import { listChapters, readSampleFiles, type SampleFiles } from "./sample-files.ts";

test.use({ hasTouch: true, viewport: { width: 390, height: 700 } });
test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

/** Opens a book of chapters that a spec has written. */
async function openRoll(
  page: Page,
  chapters: readonly string[],
  { chapter = 0, others = {} }: { chapter?: number; others?: SampleFiles } = {},
): Promise<void> {
  const own = chapters.map((markup, index) => [
    `chapter-${String(index)}.xhtml`,
    Buffer.from(markup).toString("base64"),
  ]);
  const files = Object.fromEntries(own) as SampleFiles; // because each entry is a name and a text
  await page.evaluate((opening) => window.bookPages.open({ ...opening, flow: "roll" }), {
    ...{ files: { ...others, ...files }, chapter },
    chapters: Object.keys(files),
  });
}

const heardOn = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() => window.bookPages.heard);
const shownOn = (page: Page) => page.evaluate(() => window.bookPages.openedPages().shown());

/** Scrolls to the end of the book, and returns every word that was seen, once. */
async function scrollThrough(page: Page): Promise<readonly string[]> {
  const finger = await createRollFinger(page);
  const read = [...(await wordsInWindow(page))];
  for (let step = 0; step < 200 && !(await shownOn(page)).isEnd; step += 1) {
    await finger.push(500);
    await page.waitForTimeout(220);
    const now = await wordsInWindow(page);
    // What was seen a moment ago is still there, further up.
    const known = now.findIndex((_, index) => isTail(read, now.slice(0, now.length - index)));
    expect(known, "the window goes on where it was").toBeGreaterThanOrEqual(0);
    read.push(...now.slice(now.length - known));
  }
  return read;
}

const isTail = (read: readonly string[], words: readonly string[]): boolean =>
  words.length > 0 &&
  words.every((word, index) => read[read.length - words.length + index] === word);

test("a finger scrolls through all chapters, and every word of the book is seen", async ({
  page,
}) => {
  const lengths = [600, 50, 1_500, 300];
  let first = 0;
  const chapters = lengths.map((count) => {
    const chapter = chapterOf(
      `<h1>Part</h1><p>${wordsFrom(first, count).replace(/(\S+ ){40}/g, "$&</p><p>")}</p>`,
    );
    first += count;
    return chapter;
  });
  await openRoll(page, chapters);
  const read = await scrollThrough(page);
  const numbers = read.filter((word) => /^\d+$/.test(word)).map(Number);
  expect(numbers).toEqual(Array.from({ length: first }, (_, index) => index));
  expect((await heardOn(page)).at(-1)).toBe("scrolled to chapter 3, the end");
});

test("a chapter in the middle opens at its beginning, and the one before stands above it", async ({
  page,
}) => {
  await openRoll(page, [numbered(400), numbered(400)], { chapter: 1 });
  expect((await wordsInWindow(page))[0]).toBe("0");
  await expect.poll(() => page.frames().length).toBe(3);
  await page.waitForTimeout(200);
  expect((await wordsInWindow(page))[0], "nothing has jumped").toBe("0");
  const finger = await createRollFinger(page);
  await finger.push(-600);
  await page.waitForTimeout(250);
  expect(await wordsInWindow(page)).toContain("399");
  expect((await shownOn(page)).place.chapter).toBe(0);
});

test("a tap means the same as on a page, and what is selected ends with a tap in another chapter", async ({
  page,
}) => {
  const words = `<p>Once <b>there</b> was a sea.</p>`;
  await openRoll(page, [chapterOf(words), chapterOf(words.replace("<b>", '<b id="two">'))]);
  await page.touchscreen.tap(195, 60);
  await expect.poll(() => heardOn(page)).toEqual(["tap 0.50"]);
  const { x, y } = await middleOnRoll(page, "#two");
  await page.mouse.dblclick(x, y);
  await expect.poll(() => heardOn(page)).toContain("selected there");
  await page.touchscreen.tap(195, 60);
  await expect.poll(async () => (await heardOn(page)).at(-1)).toBe("nothing is selected");
});

test("a turn leads on by a window, and two lines stay", async ({ page }) => {
  await openRoll(page, [numbered(2_000)]);
  const before = await wordsInWindow(page);
  await page.evaluate(() => window.bookPages.turn("forward"));
  const after = await wordsInWindow(page);
  expect(before).toContain(after[0]);
  expect(before.slice(0, before.length / 2)).not.toContain(after[0]);
  await page.evaluate(() => window.bookPages.turn("back"));
  expect(await wordsInWindow(page)).toEqual(before);
});

test("larger letters and another window keep the line at the top, and no place is told", async ({
  page,
}) => {
  await openRoll(page, [numbered(3_000)]);
  const finger = await createRollFinger(page);
  await finger.push(2_500);
  await page.waitForTimeout(250);
  const [first = ""] = await wordsInWindow(page);
  const { place } = await shownOn(page);
  const count = (await heardOn(page)).length;
  for (const size of [22, 30, 14, 16]) {
    await page.evaluate(
      (next) =>
        window.bookPages
          .openedPages()
          .wear({ ...window.bookPages.plainDress, size: next, flow: "roll" }),
      size,
    );
    expect((await wordsInWindow(page)).slice(0, 14)).toContain(first);
  }
  await page.setViewportSize({ width: 700, height: 390 });
  await page.waitForTimeout(100);
  await page.setViewportSize({ width: 390, height: 700 });
  await page.waitForTimeout(300);
  expect((await wordsInWindow(page)).slice(0, 14)).toContain(first);
  expect((await shownOn(page)).place).toEqual(place);
  expect(await heardOn(page)).toHaveLength(count);
});

test("the way changes while the book is open, and the place stays", async ({ page }) => {
  await openRoll(page, [numbered(400), numbered(3_000)], { chapter: 1 });
  const finger = await createRollFinger(page);
  await finger.push(1_800);
  await page.waitForTimeout(250);
  const { place } = await shownOn(page);
  const change = (flow: "pages" | "roll") =>
    page.evaluate(
      (next) => window.bookPages.openedPages().wear({ ...window.bookPages.plainDress, flow: next }),
      flow,
    );
  await change("pages");
  expect((await shownOn(page)).place).toEqual(place);
  const [first] = await page.evaluate(() => window.bookPages.shownWords());
  await change("roll");
  expect((await shownOn(page)).place).toEqual(place);
  expect((await wordsInWindow(page))[0]).toBe(first);
});

test("a picture that arrives above the reader moves nothing", async ({ page }) => {
  const pictures = dotFiles(6);
  const parts = Object.keys(pictures).map(
    (name, index) => `<p>${wordsFrom(index * 100, 100)}</p><p><img src="${name}" alt=""/></p>`,
  );
  await openRoll(page, [chapterOf(parts.join("")), numbered(500)], {
    chapter: 1,
    others: pictures,
  });
  const before = await wordsInWindow(page);
  await page.waitForTimeout(600);
  expect(await wordsInWindow(page)).toEqual(before);
});

test("a long real book scrolls fast to its end", async ({ page }) => {
  const files = readSampleFiles("walden-economy");
  await page.evaluate((opening) => window.bookPages.open(opening), {
    ...{ files, chapters: listChapters(files) },
    flow: "roll" as const,
  });
  const finger = await createRollFinger(page);
  for (let step = 0; step < 15; step += 1) await finger.flick("forward");
  await expect
    .poll(async () => (await shownOn(page)).place.charactersBefore)
    .toBeGreaterThan(10_000);
  expect((await wordsInWindow(page)).length).toBeGreaterThan(50);
  expect(page.frames().length, "what is far away is empty").toBeLessThan(12);
});

test("a flick back runs on over chapters that arrive above the window", async ({ page }) => {
  await openRoll(
    page,
    Array.from({ length: 12 }, () => numbered(450)),
    { chapter: 10 },
  );
  const finger = await createRollFinger(page);
  await page.waitForTimeout(500);
  for (let time = 0; time < 3; time += 1) {
    await finger.flick("back");
    await page.waitForTimeout(300);
  }
  await expect.poll(async () => (await shownOn(page)).place.chapter).toBeLessThan(6);
});

test("a mark is seen and answers a tap, and so does a link", async ({ page }) => {
  await openRoll(page, [
    chapterOf('<p>Once <b id="there">there</b> was a <a id="sea" data-link="7">sea</a>.</p>'),
    chapterOf('<p id="far">Far away.</p>'),
  ]);
  const there = await middleOnRoll(page, "#there");
  await page.mouse.dblclick(there.x, there.y);
  await expect.poll(() => heardOn(page)).toContain("selected there");
  await page.evaluate(() => {
    const { openedPages, selected } = window.bookPages;
    const { from, to } = selected() ?? {};
    if (from === undefined || to === undefined) throw new Error("Nothing was selected.");
    openedPages().deselect();
    openedPages().mark([{ id: "one", tone: "yellow", from, to }]);
  });
  expect(await page.evaluate(() => window.bookPages.openedPages().seenMarks())).toEqual(["one"]);
  await page.touchscreen.tap(there.x, there.y);
  await expect.poll(() => heardOn(page)).toContain("mark one");
  const sea = await middleOnRoll(page, "#sea");
  await page.touchscreen.tap(sea.x, sea.y);
  await expect.poll(async () => (await heardOn(page)).at(-1)).toMatch(/^link 7,/);
});

test("a mark in a line of which more than half is cut off is not seen", async ({ page }) => {
  await openRoll(page, [
    chapterOf(`<p>${wordsFrom(0, 100)} <b id="there">there</b> ${wordsFrom(100, 900)}</p>`),
  ]);
  const there = await middleOnRoll(page, "#there");
  await page.mouse.dblclick(there.x, there.y);
  await expect.poll(() => heardOn(page)).toContain("selected there");
  await page.evaluate(() => {
    const { openedPages, selected } = window.bookPages;
    const { from } = selected() ?? {};
    if (from === undefined) throw new Error("Nothing was selected.");
    openedPages().deselect();
    openedPages().mark([{ id: "one", from, to: from }]);
  });
  const seen = () => page.evaluate(() => window.bookPages.openedPages().seenMarks());
  const middle = async () => (await middleOnRoll(page, "#there")).y;

  await page.mouse.wheel(0, there.y - 4);
  await expect.poll(middle).toBeLessThan(7);
  expect(await seen()).toEqual(["one"]);
  await page.mouse.wheel(0, 8);
  await expect.poll(middle).toBeLessThan(-2);
  expect(await seen()).toEqual([]);
});

test("on a roll a picture has its glass too, which goes with the text", async ({ page }) => {
  const parts = `<p>${wordsFrom(0, 20)}</p><div><img src="dot-0.svg" alt="A dot"/></div><p>${wordsFrom(20, 900)}</p>`;
  await openRoll(page, [chapterOf(parts)], { others: dotFiles(1) });
  const before = await findGlass(page);
  const finger = await createRollFinger(page);
  await finger.push(60);
  await expect.poll(async () => (await findGlass(page)).y).toBeLessThan(before.y - 20);
  await page.waitForTimeout(300); // a touch on a roll that still moves only stops it
  const { x, y } = await findGlass(page);
  await page.touchscreen.tap(x, y);
  await expect.poll(() => heardOn(page)).toContain("picture A dot");
});
