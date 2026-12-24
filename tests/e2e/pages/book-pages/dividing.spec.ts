// What is higher than a page is divided between several, however the book makes a box of it: nothing of its end is lost.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { chapterOf, showChapter, wordsFrom } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

test.use({ viewport: { width: 412, height: 915 } });
test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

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
  // Around rows and cells that stand in no table the browser makes one, for which there is no element.
  `<table style="display: block">${rowsOf(50)}</table>`,
  `<table style="display: contents">${rowsOf(50)}</table>`,
  `<table><tbody style="display: contents">${rowsOf(50)}</tbody></table>`,
  `<table><tr style="display: contents"><td>${wordsFrom(0, 1_500)}</td></tr></table>`,
  `<table><tr style="display: block"><td>${wordsFrom(0, 1_500)}</td></tr></table>`,
  `<div><p style="display: table-cell">${wordsFrom(0, 1_500)}</p></div>`,
  `<div><p style="display: table-row"><span>${wordsFrom(0, 1_500)}</span></p></div>`,
  // No cells: what stands in this row is text, one part below the other.
  `<div style="display: table-row">${Array.from({ length: 50 }, (_, part) => `<p>${wordsFrom(part * 30, 30)}</p>`).join("")}</div>`,
  // Each of them is low, and only together they are higher than the page.
  Array.from(
    { length: 50 },
    (_, row) => `<p style="display: table-row">${wordsFrom(row * 30, 30)}</p>`,
  ).join(""),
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

test("a book that lets every style change slowly is laid out at once", async ({ page }) => {
  const slowly = "<style>* { transition: all 9s allow-discrete }</style>";
  for (const high of HIGH.slice(0, 3)) {
    await showChapter(page, chapterOf(`${high}<p>1500</p>`, slowly));
    const shown = await page.evaluate(() => window.bookPages.walk());
    expect(new Set(shown.flat()).size).toBe(1_501);
    expect(shown.at(-1)).toContain("1500"); // and no empty page comes after it
  }
});

/** Returns the boxes of a table and of the cells in its third row. */
async function measureTable(page: Page, rows: number, style: string) {
  const row = "<tr><td>ab</td><td>cd ef</td><td>1</td></tr>";
  const table = `<table>${row.repeat(rows)}</table>`;
  await showChapter(page, chapterOf(table, `<style>${style}</style>`));
  return page.evaluate(() =>
    [...window.bookPages.shownPage().querySelectorAll("table, tr:nth-child(3) td")].map(
      (element) => {
        const { left = 0, width = 0, height = 0 } = element.getClientRects()[0] ?? {};
        return { left, width, height: element.localName === "table" ? 0 : height }; // more rows are higher, of course
      },
    ),
  );
}

for (const style of [
  "",
  "table { margin: 0 auto }",
  "table { display: block }",
  "table { display: inline-table }",
  "table { width: 80% } td { width: 33%; max-width: 50px }",
  "td { border: 1px solid; padding: 3px 7px }",
  "table { border-collapse: collapse } td { border: 1px solid; padding: 3px 7px }",
  "td { padding: 0 90px }", // so wide that it is made smaller
]) {
  test(`a long table looks like a short one, which every browser can show: "${style}"`, async ({
    page,
  }) => {
    const short = await measureTable(page, 5, style);
    const long = await measureTable(page, 150, style);
    expect(long).toHaveLength(4);
    for (const [index, box] of long.entries()) {
      for (const side of ["left", "width", "height"] as const) {
        // The space at the edge of the table is lost, 2 pixels. If a word went into a new line, it would be 19.
        const difference = Math.abs(box[side] - (short[index]?.[side] ?? 0));
        expect(difference, `${side} of box ${String(index)}`).toBeLessThan(3);
      }
    }
  });
}

test("a long table keeps its columns, also beside a cell that reaches over two rows", async ({
  page,
}) => {
  // The cells stand in the direction of the table. That of a row or of a cell is only for the text in it.
  for (const [direction, inside, style] of [
    ["ltr", "ltr", ""],
    ["rtl", "rtl", ""],
    ["ltr", "rtl", ""],
    ["ltr", "ltr", "td { padding: 0 120px }"], // so wide that it is made smaller
  ] as const) {
    const merged = '<tr><td rowspan="2">a</td><td>b</td></tr><tr><td class="second">c</td></tr>';
    const rows = `<tbody dir="${inside}">${rowsOf(50)}${merged}</tbody>`;
    const table = `<table dir="${direction}">${rows}</table>`;
    await showChapter(page, chapterOf(table, `<style>${style}</style>`));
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
    expect(
      Math.max(...starts) - Math.min(...starts),
      `${direction}, ${inside}, ${style}`,
    ).toBeLessThan(2); // what the browsers round when they make a table smaller
  }
});

test("the end of a part that the reader opens in a table is seen", async ({ page }) => {
  // The table was as high as one line. In Firefox, which divides none, the text makes no new page, but a higher one.
  const hidden = `<details><summary>0</summary>${wordsFrom(1, 999)}</details>`;
  await showChapter(page, chapterOf(`<table><tr><td>${hidden}</td></tr></table>`));
  const shown = await page.evaluate(() => {
    window.bookPages.shownPage().querySelector("details")?.setAttribute("open", "");
    return window.bookPages.walk();
  });
  expect(shown.length).toBeGreaterThan(1);
  expect(shown.at(-1)).toContain("999");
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
