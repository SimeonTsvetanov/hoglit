// The styles of a book on pages that are columns: nothing reaches out of its page, nothing is cut off, and what fits already
// stays as the book has it.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { chapterOf, dotFiles, showChapter, wordsFrom } from "./made-up-chapter.ts";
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

/** Styles that make one box of all the text, in ways in which a browser divides none between two pages. */
const UNDIVIDED = [
  "div { overflow: auto }",
  "div { overflow: hidden; max-height: 900px }",
  ":root :first-child { overflow: hidden !important; max-height: 900px !important }",
  "body { overflow-x: hidden }",
  "div { display: inline-block; width: 100% }",
  "div { display: inline-table }",
];

for (const style of UNDIVIDED) {
  test(`a box that is higher than the page is seen to its end: ${style}`, async ({ page }) => {
    const text = Array.from({ length: 30 }, (_, part) => `<p>${wordsFrom(part * 50, 50)}</p>`);
    // What stands behind the box would lie on its text if the box ended too early.
    const chapter = chapterOf(`<div>${text.join("")}</div>1500`, `<style>${style}</style>`);
    await showChapter(page, chapter);
    // The box becomes one that can be divided once it is laid out.
    const shown = await page.evaluate(() => window.bookPages.walk());
    expect(shown.length).toBeGreaterThan(2);
    expect(shown.flat()).toEqual(Array.from({ length: 1_501 }, (_, word) => String(word)));
  });
}

/** Writes the rows of a table with one number in the first cell and many in the second. */
const rowsOf = (count: number, attributes = ""): string =>
  Array.from({ length: count }, (_, row) => {
    const long = wordsFrom(row * 30 + 1, 29);
    return `<tr ${attributes}><td>${String(row * 30)}</td><td>${long}</td></tr>`;
  }).join("");

/** Tables with the words from 0 to 1499, which Firefox puts on one page, however high they are. */
const HIGH = [
  `<table><tr><td>${wordsFrom(0, 1_500)}</td></tr></table>`,
  `<table><tr><td><table><tr><td>${wordsFrom(0, 1_500)}</td></tr></table></td></tr></table>`,
  `<table>${rowsOf(50)}</table>`,
  // For a table these heights are the least that it has, and for another box they would be all.
  `<table height="99" style="height: 99px">${rowsOf(50, 'height="9" style="height: 9px"')}</table>`,
  `<div style="display: table"><p style="display: table-cell">${wordsFrom(0, 1_500)}</p></div>`,
  // The table inside becomes higher than the page only once the one around it is opened.
  `<table width="50%" height="1000"><tr><td><table><tr><td>${wordsFrom(0, 900)}</td><td width="50%"></td></tr></table></td></tr>
    <tr><td><table width="900"><tr><td></td></tr></table></td></tr></table><p>${wordsFrom(900, 600)}</p>`,
  `<table><caption>${wordsFrom(0, 1_499)}</caption><tr><td>1499</td></tr></table>`,
];

test("a table that is higher than the page is seen to its end", async ({ page }) => {
  for (const high of HIGH) {
    await showChapter(page, chapterOf(`${high}<p>1500</p>`));
    const shown = await page.evaluate(() => window.bookPages.walk());
    // In a row that goes on over the page the second cell begins before the first one ends, so the order is not asked for.
    const words = shown.flat().map(Number);
    expect(
      words.toSorted((one, other) => one - other),
      high,
    ).toEqual(Array.from({ length: 1_501 }, (_, word) => word));
    expect(shown.at(-1), high).toContain("1500"); // it stands behind the box, and not on it
  }
});

test("a long table keeps its columns, also beside a cell that reaches over two rows", async ({
  page,
}) => {
  // The cells stand in the direction of the table. That of a row or of a cell is only for the text in it.
  for (const [direction, inside] of [
    ["ltr", "ltr"],
    ["rtl", "rtl"],
    ["ltr", "rtl"],
  ] as const) {
    const merged = '<tr><td rowspan="2">a</td><td>b</td></tr><tr><td class="second">c</td></tr>';
    const rows = `<tbody dir="${inside}">${rowsOf(50)}${merged}</tbody>`;
    const table = `<table dir="${direction}">${rows}</table>`;
    await showChapter(page, chapterOf(table));
    const starts = await page.evaluate(() => {
      const width = document.querySelector("foliate-paginator")?.size ?? 0;
      const cells = window.bookPages
        .shownPage()
        .querySelectorAll("td + td:not([rowspan]), .second");
      return [...cells].flatMap((cell) =>
        [...cell.getClientRects()].map(({ left }) => left % width),
      );
    });
    expect(starts.length).toBeGreaterThan(50);
    expect(Math.max(...starts) - Math.min(...starts), `${direction}, ${inside}`).toBeLessThan(1);
  }
});

test("a box that hides its end by a style of its own is seen to it", async ({ page }) => {
  const style = "overflow: hidden !important; max-height: 900px !important";
  await showChapter(page, chapterOf(`<div style="${style}"><p>${wordsFrom(0, 900)}</p></div>`));
  const shown = await page.evaluate(() => window.bookPages.walk());
  expect(shown.flat()).toHaveLength(900);
});

test("a long program that scrolls in the book is seen to its end", async ({ page }) => {
  const lines = Array.from({ length: 150 }, (_, line) => String(line)).join("\n");
  const style = "<style>pre { overflow: auto; height: 200px }</style>";
  await showChapter(page, chapterOf(`<pre>${lines}</pre><p>150</p>`, style));
  const shown = await page.evaluate(() => window.bookPages.walk());
  expect(shown.flat()).toEqual(Array.from({ length: 151 }, (_, line) => String(line)));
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
  const table = `<table><tr>${"<td>c</td>".repeat(42)}</tr></table>`;
  await showChapter(page, chapterOf(table));
  const zoom = async () => (await zoomsOf(page, "table"))[0];
  expect(Number(await zoom())).toBeLessThan(1);
  await page.setViewportSize({ width: 1_300, height: 915 });
  await expect.poll(zoom).toBe("");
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
