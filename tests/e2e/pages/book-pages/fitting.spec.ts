// The styles of a book on pages that are columns: nothing reaches out of its page, and what fits already stays as the book has
// it. What is higher than a page is in dividing.spec.ts.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { chapterOf, dotFiles, showChapter } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

test.use({ viewport: { width: 412, height: 915 } });
test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

/** Boxes that a book makes wider than a page, each in its own way. */
const WIDE = [
  '<table width="900"><tr><td>one two</td><td>three</td></tr></table>',
  '<table><tr><td style="min-width: 700px">one</td><td style="white-space: nowrap">two three four five six seven eight nine ten eleven twelve</td></tr></table>',
  `<table><tr>${"<td>hedgehogs</td>".repeat(12)}</tr></table>`,
  '<div style="width: 600px; margin-left: 50px; padding: 20px">one two three</div>',
  '<div style="width: 100%; padding: 30px"><div style="width: 100%; margin: 0 20px">one two</div></div>',
  // Limits of the book that leave no room for the margins of the box itself.
  '<style>img { max-width: 100%; margin: 0 1em }</style><img src="dot-0.svg" width="900" height="600" alt="dot"/>',
  '<img style="max-width: 300px; margin: 0 5em" src="dot-0.svg" width="900" height="600" alt="dot"/>',
  '<figure style="width: 100%; max-width: 100%; margin: 1em 40px">one</figure>',
  '<div style="width: 600px; max-width: none; margin: 0 30px">one</div>',
  '<div style="min-width: 700px">one</div>',
  '<div style="float: left; width: 500px">one two</div>',
  '<div style="width: 60vw">one two</div>',
  '<p style="font-size: 4vw; margin-left: 5vw">one two</p>',
  '<p style="white-space: nowrap">one two three four five six seven eight nine ten eleven twelve thirteen</p>',
  `<pre>one two three four five six seven eight nine ten eleven twelve ${"x".repeat(90)}</pre>`,
  `<p>${"x".repeat(120)}</p>`,
  `<table><tr>${"<td>c</td>".repeat(40)}</tr></table>`,
  '<table cellpadding="8"><tr><td style="padding: 0 200px">one</td><td style="padding: 0 200px">two</td></tr></table>',
  '<blockquote><table><tr><td><img src="dot-0.svg" width="600" height="300" alt="dot"/></td></tr></table></blockquote>',
  '<div style="display: grid; grid-template-columns: 300px 300px"><p>one</p><p>two</p></div>',
  '<div style="display: flex"><p style="flex: 0 0 300px">one</p><p style="flex: 0 0 300px">two</p></div>',
  `<math xmlns="http://www.w3.org/1998/Math/MathML"><mrow>${"<mi>x</mi><mo>+</mo>".repeat(20)}<mi>x</mi></mrow></math>`,
  '<div style="position: relative; left: 50%; margin-left: -50vw; width: 100vw">one two</div>',
  "<style>body { width: 600px }</style>",
  "<style>body { min-width: 900px }</style>",
  "<style>body { width: 120% }</style>",
];

test("a table, a box or a line that is wider than the page stays inside it", async ({ page }) => {
  for (const wide of WIDE) {
    await showChapter(page, chapterOf(`<p>before</p>${wide}<p>after</p>`), dotFiles(1));
    // A box that sticks out of its page reaches into the next one.
    const outside = await page.evaluate(() => {
      const width = document.querySelector("foliate-paginator")?.size ?? 0;
      return [...window.bookPages.shownPage().body.querySelectorAll("*")]
        .flatMap((element) => [...element.getClientRects()])
        .filter(({ left, right }) => Math.floor(left / width) !== Math.floor((right - 1) / width));
    });
    expect(outside, wide).toEqual([]);
  }
});

/** Returns the width of each element that a selector finds. */
const widthsOf = (page: Page, selector: string): Promise<readonly number[]> =>
  page.evaluate(
    (wanted) =>
      [...window.bookPages.shownPage().querySelectorAll(wanted)].map(
        (element) => element.getClientRects()[0]?.width ?? 0,
      ),
    selector,
  );

/** Returns how much smaller each element that a selector finds was made, or "" for one that was not. */
const zoomsOf = (page: Page, selector: string): Promise<readonly string[]> =>
  page.evaluate(
    (wanted) =>
      [...window.bookPages.shownPage().querySelectorAll<HTMLElement>(wanted)].map(
        ({ style }) => style.zoom,
      ),
    selector,
  );

test("a box that the book keeps narrow stays narrow", async ({ page }) => {
  const words = "sea and sand ".repeat(20);
  await showChapter(
    page,
    chapterOf(
      `<p>${words}</p><p class="poem">${words}</p><p style="max-width: 130px">${words}</p>
      <div><img src="dot-0.svg" width="300" height="200" alt="dot"/></div><table><tr><td>one</td></tr></table>`,
      "<style>.poem { max-width: 120px } img { max-width: 30% }</style>",
    ),
    dotFiles(1),
  );
  const [whole = 0, ...narrow] = await widthsOf(page, "p");
  expect(narrow).toEqual([120, 130]);
  const [picture = 0] = await widthsOf(page, "img");
  expect(picture).toBeCloseTo(0.3 * whole, 0);
  const [table = 0] = await widthsOf(page, "table");
  expect(table).toBeLessThan(60); // a table that fits is made neither smaller nor wider
});

test("a picture in a table gets narrower with its column, and the text beside it keeps its size", async ({
  page,
}) => {
  const picture = '<img src="dot-0.svg" alt="dot"/>';
  const tables = [
    `<table class="t"><tr><td>sea and sand and hedgehogs</td><td>${picture}</td></tr></table>`,
    // The usual way to make the words below a picture as wide as it is.
    `<figure class="t" style="display: table">${picture}<figcaption style="display: table-caption">sea</figcaption></figure>`,
    `<div class="t" style="display: grid; grid-template-columns: 1fr 1fr"><p>sea</p><p>${picture}</p></div>`,
  ];
  for (const table of tables) {
    for (const style of ["", "<style>img { max-width: 100% }</style>"]) {
      await showChapter(page, chapterOf(table, style), dotFiles(1));
      await expect.poll(async () => (await widthsOf(page, "img"))[0]).toBeGreaterThan(100);
      expect(await zoomsOf(page, ".t"), table).toEqual([""]);
    }
  }
});

test("a picture whose margins are too wide for the page gets narrower, and is always there", async ({
  page,
}) => {
  for (const [sheet, style, width] of [
    ["", "max-width: 100px; margin-right: 300px", 100], // it fits, and where its margin ends nobody sees
    ["p { text-indent: 150px }", "max-width: 100px; margin-left: 150px", 100],
    ["", "max-width: 300px; margin: 0 5em", 204],
    // Together the margins are wider than the text, 364. The picture keeps a quarter of that.
    ["", "max-width: 300px; margin: 0 12em", 91],
    ["", "max-width: 300px; margin: 0 60%", 91],
    ["body { direction: rtl }", "max-width: 300px; margin: 0 12em", 91],
  ] as const) {
    const picture = `<img style="${style}" src="dot-0.svg" width="900" height="600" alt="dot"/>`;
    await showChapter(page, chapterOf(`<p>${picture}</p>`, `<style>${sheet}</style>`), dotFiles(1));
    const [found = 0] = await widthsOf(page, "img");
    expect(Math.round(found), `${sheet} ${style}`).toBe(width);
    const pages = await page.evaluate(() => document.querySelector("foliate-paginator")?.pages);
    expect(pages, `${sheet} ${style}`).toBe(3); // one, and the engine counts an empty one at each end
  }
});

test("a table in one that was made smaller is not made smaller once more", async ({ page }) => {
  const cell = (content: string) => `<td style="padding: 0 12px">${content}</td>`;
  const inner = `<table><tr>${"<td>word</td>".repeat(6)}</tr></table>`;
  const table = `<table><tr>${cell("ccccc").repeat(11)}${cell(inner)}</tr></table>`;
  await showChapter(page, chapterOf(`<p>text</p>${table}`));
  const [outerZoom, innerZoom] = await zoomsOf(page, "table");
  expect(Number(outerZoom)).toBeLessThan(1);
  expect(innerZoom).toBe("");
  // And no smaller than it has to be.
  const [[text = 0], [outer = 0]] = [await widthsOf(page, "p"), await widthsOf(page, "table")];
  expect(outer / text).toBeGreaterThan(0.98);
});

test("of a wide table inside another one only the inner one is made smaller", async ({ page }) => {
  const inner = `<table class="inner"><tr>${"<td>c</td>".repeat(80)}</tr></table>`;
  await showChapter(page, chapterOf(`<table><tr><td>${inner}</td></tr></table>`));
  const [outerZoom, innerZoom] = await zoomsOf(page, "table");
  expect(outerZoom).toBe("");
  expect(Number(innerZoom)).toBeGreaterThan(0);
  expect(Number(innerZoom)).toBeLessThan(1);
});

test("a picture is as high as the book wants, and never higher than a page", async ({ page }) => {
  const heights = () =>
    page.evaluate(() =>
      [...window.bookPages.shownPage().images].map(({ offsetHeight }) => offsetHeight),
    );
  const show = (style: string) =>
    showChapter(
      page,
      chapterOf(`<p><img src="dot-0.svg" alt="dot" style="height: 3000px; ${style}"/></p>`),
      dotFiles(1),
    );
  await show("max-height: 3em");
  expect(await heights()).toEqual([48]);
  // The last one is a share of a height that nobody has given, and that is no limit at all.
  for (const style of ["", "max-height: none", "max-height: 2000px", "max-height: 100%"]) {
    await page.setViewportSize({ width: 412, height: 500 });
    await show(style);
    const [low = 0] = await heights();
    expect(low, style).toBeGreaterThan(200);
    expect(low, style).toBeLessThan(500);
    await page.setViewportSize({ width: 412, height: 915 });
    await expect.poll(heights, style).toEqual([low + 415]);
  }
});

test("a table that was made smaller grows again with the window", async ({ page }) => {
  // Too wide for the narrow page and not for the wide one, whatever letters a browser has.
  const table = `<table><tr>${"<td>c</td>".repeat(30)}</tr></table>`;
  await showChapter(page, chapterOf(table));
  const zoom = async () => (await zoomsOf(page, "table"))[0];
  expect(Number(await zoom())).toBeLessThan(1);
  await page.setViewportSize({ width: 1_300, height: 915 });
  await expect.poll(zoom).toBe("");
});

test("a formula that was made smaller twice grows again with the window", async ({ page }) => {
  // Its spaces do not get narrower as fast as its letters, so in Firefox once is not enough.
  const signs = "<mi>x</mi><mo>+</mo>".repeat(40);
  const formula = `<math xmlns="http://www.w3.org/1998/Math/MathML"><mrow>${signs}<mi>x</mi></mrow></math>`;
  await showChapter(page, chapterOf(`<p>${formula}</p>`));
  const zoom = async () => Number((await zoomsOf(page, "math"))[0] ?? 0) || 1;
  const small = await zoom();
  expect(small).toBeLessThan(1);
  await page.setViewportSize({ width: 2_600, height: 915 });
  await expect.poll(zoom).toBeGreaterThan(1.5 * small);
});

test("lengths by the window mean one page, in the sheets and in the elements", async ({ page }) => {
  const styled = '<p class="wide">sheet</p><p style="font-size: 5vw">element</p>';
  await showChapter(page, chapterOf(styled, "<style>.wide { font-size: 5vw }</style>"));
  const { pageWidth, sizes } = await page.evaluate(() => {
    const { body, defaultView } = window.bookPages.shownPage();
    const paginator = document.querySelector("foliate-paginator");
    if (defaultView === null || paginator === null) throw new Error("No book is open.");
    return {
      pageWidth: paginator.size,
      sizes: [...body.querySelectorAll("p")].map((one) =>
        Number.parseFloat(defaultView.getComputedStyle(one).fontSize),
      ),
    };
  });
  expect(sizes).toHaveLength(2);
  for (const size of sizes) expect(size).toBeCloseTo(pageWidth / 20, 1);
});

test("a break of paper begins a page, in the sheets and in the elements", async ({ page }) => {
  const parts = `<p>text</p><h2 class="new">sheet</h2>
    <h2 style="page-break-before: always">element</h2>`;
  await showChapter(page, chapterOf(parts, "<style>.new { break-before: page }</style>"));
  const pages = await page.evaluate(() => {
    const paginator = document.querySelector("foliate-paginator");
    if (paginator === null) throw new Error("No book is open.");
    return [...window.bookPages.shownPage().body.children].map((one) =>
      paginator.pageAt(one.getBoundingClientRect()),
    );
  });
  expect(pages).toEqual([1, 2, 3]);
});

test("a long word in a heading stays whole: the space between the letters goes first, then the size", async ({
  page,
}) => {
  const heading = (style: string) =>
    `<h1 style="${style}">A Wonderlandish Adventure</h1><p>one two three</p>`;
  /** Reads into how many lines the longest word is broken, the space between its letters, and how large they are. */
  const readHeading = () =>
    page.evaluate(() => {
      const words = window.bookPages.shownPage().querySelector("h1");
      const text = words?.firstChild;
      if (!words || !text) throw new Error("The chapter has no heading.");
      const range = words.ownerDocument.createRange();
      range.setStart(text, 2);
      range.setEnd(text, 15);
      const tops = [...range.getClientRects()].map(({ top }) => Math.round(top));
      const { letterSpacing, zoom, fontSize } = getComputedStyle(words);
      return {
        lines: new Set(tops).size,
        letterSpacing,
        size: parseFloat(fontSize) * Number(zoom),
      };
    });
  await showChapter(page, chapterOf(heading("font-size: 34px; letter-spacing: 0.5em")));
  expect(await readHeading()).toMatchObject({ lines: 1, letterSpacing: "normal" });
  await showChapter(page, chapterOf(heading("font-size: 90px")));
  const large = await readHeading();
  expect(large.lines).toBe(1);
  expect(large.size).toBeLessThan(90);
  await showChapter(page, chapterOf(heading("font-size: 30px; letter-spacing: 1px")));
  expect(await readHeading()).toMatchObject({ lines: 1, letterSpacing: "1px" });
});
