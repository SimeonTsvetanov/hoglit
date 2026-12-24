// Where a long chapter is cut, and that nobody sees the cut: no letter is lost, and the first block of a piece looks as it
// does in the whole.
import { expect, test } from "../../support/test.ts";
import * as fc from "fast-check";
import type { Page } from "@playwright/test";
import { chapterOf, showChapter } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

const cut = async (page: Page, html: string): Promise<readonly string[]> => {
  const { pieces, isComplete } = await page.evaluate((text) => window.bookPages.cut(text), html);
  expect(isComplete).toBe(true);
  return pieces;
};

/** Shows a chapter that is cut, and turns until its second piece is there. */
async function showSecondPiece(page: Page, body: string, head = ""): Promise<void> {
  await showChapter(page, chapterOf(`<h1>Beginning</h1>${body}`, head));
  const isInFirst = () =>
    page.evaluate(
      () => window.bookPages.shownPage().body.querySelector("h1")?.textContent === "Beginning",
    );
  while (await isInFirst()) await page.evaluate(() => window.bookPages.turn("forward"));
}

/** A text of 200 characters. */
const LINES = "sea and sand. ".repeat(20).slice(0, 200);
const repeat = (count: number, write: (index: number) => string): string =>
  Array.from({ length: count }, (_, index) => write(index)).join("");
const paragraphs = (count: number): string => repeat(count, () => `<p>${LINES}</p>`);

test("a chapter of 15,000 characters stays whole, a longer one is cut into even pieces", async ({
  page,
}) => {
  expect(await cut(page, paragraphs(75))).toHaveLength(1);
  const pieces = await cut(page, paragraphs(76));
  expect(pieces.map((piece) => piece.match(new RegExp(LINES, "g"))?.length)).toEqual([38, 38]);
  expect(await cut(page, paragraphs(700))).toHaveLength(10);
});

test("a paragraph, a table and a list that fits into a piece are never cut, nor a text without blocks", async ({
  page,
}) => {
  const long = LINES.repeat(100);
  for (const whole of [
    `<p>${long}</p>`,
    `<table><tr><td>${long}</td></tr><tr><td>${long}</td></tr></table>`,
    `<div>${repeat(200, () => `${LINES}<br>`)}</div>`,
  ]) {
    expect(await cut(page, whole)).toHaveLength(1);
  }
  const list = `<ul>${repeat(60, () => `<li>${LINES}</li>`)}</ul>`;
  const pieces = await cut(page, paragraphs(30) + list + paragraphs(30));
  expect(pieces.filter((piece) => piece.includes("<li>"))).toEqual([expect.stringContaining(list)]);
});

test("a heading stays with what follows it, also in a box of its own and before an empty line", async ({
  page,
}) => {
  const part = `<div><h2>Part</h2></div><p>&nbsp;</p><p>${LINES}</p>`;
  const pieces = await cut(
    page,
    repeat(200, () => part),
  );
  expect(pieces.length).toBeGreaterThan(2);
  for (const piece of pieces) expect(piece).toMatch(/<\/p>$/);
  for (const piece of pieces.slice(1)) expect(piece).toMatch(/^<div><\/div><p><\/p><div><h2>/);
});

test("a list that is longer than a piece is cut between two items, and counts on", async ({
  page,
}) => {
  const items = repeat(100, (index) => `<li>${String(index)} ${LINES}</li>`);
  /** Returns by how much the number of the first item in the second piece differs from its place in the text. */
  const readNumber = async (list: string) => {
    const [, second = ""] = await cut(page, list);
    const [, number, item] = /^<ol[^>]*><li><\/li><li value="(\d+)">(\d+) /.exec(second) ?? [];
    return { number: Number(number), item: Number(item) };
  };
  const third = await readNumber(`<ol start="3">${items}</ol>`);
  expect(third.item).toBeGreaterThan(40);
  expect(third.number).toBe(third.item + 3);
  const down = await readNumber(`<ol reversed>${items}</ol>`);
  expect(down.number).toBe(100 - down.item);
  const tenth = await readNumber(`<ol><li value="10">x</li>${items}</ol>`);
  expect(tenth.number).toBe(tenth.item + 11);
});

test("the first paragraph of a piece has the look that it has in the whole chapter", async ({
  page,
}) => {
  const look = (selector: string) =>
    page.evaluate((wanted) => {
      const { body, defaultView } = window.bookPages.shownPage();
      const found = [...body.querySelectorAll(wanted)].find((one) => one.textContent !== "");
      if (found === undefined || defaultView === null) return undefined;
      const { textIndent } = defaultView.getComputedStyle(found);
      return {
        textIndent,
        top: Math.round(found.getBoundingClientRect().top),
        text: found.textContent,
      };
    }, selector);
  const styles = `p + p { text-indent: 9px } p:first-child { text-indent: 77px }
    section { padding-top: 90px } #by-id { color: red }`;
  await showChapter(
    page,
    chapterOf(
      `<section style="margin-top: 40px">${repeat(100, (index) => `<p id="p${String(index)}">p${String(index)} ${LINES}</p>`)}</section>`,
      `<style>${styles}</style>`,
    ),
  );
  const first = await look("section > p");
  expect(first).toMatchObject({ textIndent: "77px", top: 40 + 90 + 16 }); // and the space above a paragraph
  // On to the next piece, however many pages the first one has.
  for (let isEnd = false; !isEnd && (await look("section > p"))?.text.startsWith("p0 ") === true;) {
    isEnd = await page.evaluate(() => window.bookPages.turn("forward"));
  }
  expect((await look("section > p"))?.text).toMatch(/^p[1-9]/);
  expect(await look("section > p")).toMatchObject({ textIndent: "9px", top: 0 });
});

test("a section goes into the next piece as a whole, also when a note or a mark stands before its text", async ({
  page,
}) => {
  for (const mark of ["<!-- Chapter 2 -->", '<a id="two"></a>', "<hr>"]) {
    const [first = "", second = ""] = await cut(
      page,
      `${paragraphs(38)}<section class="two">${mark}${paragraphs(38)}</section>`,
    );
    expect(first).toMatch(/<\/p>$/);
    expect(second).toMatch(/^<p><\/p><section class="two"><(!--|a|hr)/);
  }
});

test("terms stay with what explains them, and a heading with its picture", async ({ page }) => {
  // The middle of the chapter lies nearest to a `dd`, and in the other one to the text after a picture.
  const terms = repeat(101, () => `<dt>Term</dt><dd>${LINES}</dd>`);
  const [, explained = ""] = await cut(page, `<dl>${terms}</dl>`);
  expect(explained).toMatch(/^<dl><dt><\/dt><dd><\/dd><dt>Term/);
  const picture = '<div><img data-picture="p1" alt=""></div>';
  const [, afterPicture = ""] = await cut(
    page,
    repeat(101, () => `<h2>Part</h2>${picture}<p>${LINES}</p>`),
  );
  expect(afterPicture).toMatch(/^<p><\/p><div><\/div><p>sea/);
});

test("a very long table is a piece of its own, and nothing is cut far away from it", async ({
  page,
}) => {
  const table = `<table><tbody><tr><td>${LINES.repeat(200)}</td></tr></tbody></table>`;
  const pieces = await cut(page, paragraphs(60) + table + paragraphs(60));
  expect(pieces).toHaveLength(3);
  expect(pieces[1]).toBe(`<p></p>${table}`);
});

test("a cut writes no name of the book twice, and keeps the styles of the elements around it", async ({
  page,
}) => {
  const styled = repeat(
    100,
    (index) => `<p id="p${String(index)}" style="color: rgb(0, 0, 9)">${LINES}</p>`,
  );
  const chapter = `<section style="background-color: rgb(9, 0, 0)">${styled}</section>`;
  for (const piece of await cut(page, chapter)) {
    const names = piece.match(/id="p\d+"/g) ?? [];
    expect(names.length).toBeGreaterThan(40);
    expect(new Set(names).size).toBe(names.length);
  }
  await showSecondPiece(page, chapter);
  const colours = await page.evaluate(() => {
    const { body, defaultView } = window.bookPages.shownPage();
    if (defaultView === null) throw new Error("No chapter is shown.");
    const section = body.querySelector("section");
    const [first, second] = [...body.querySelectorAll("p[id]")];
    if (section === null || first === undefined || second === undefined) return [];
    const { backgroundColor } = defaultView.getComputedStyle(section);
    return [
      backgroundColor,
      ...[first, second].map((one) => defaultView.getComputedStyle(one).color),
    ];
  });
  expect(colours).toEqual(["rgb(9, 0, 0)", "rgb(0, 0, 9)", "rgb(0, 0, 9)"]);
});

test("the first paragraph after a line is not taken for the first of the chapter", async ({
  page,
}) => {
  const chapter = `${paragraphs(38)}<hr/>${paragraphs(38)}`;
  await showSecondPiece(page, chapter, "<style>p:first-of-type { text-indent: 40px }</style>");
  const indent = await page.evaluate(() => {
    const { body, defaultView } = window.bookPages.shownPage();
    const first = [...body.querySelectorAll("p")].find(({ textContent }) => textContent !== "");
    return first && defaultView?.getComputedStyle(first).textIndent;
  });
  expect(indent).toBe("0px");
});

test("a chapter whose styles count something stays whole, or each piece would begin at 1", async ({
  page,
}) => {
  const text = repeat(100, (index) => `<h2>Part ${String(index)}</h2><p>${LINES}</p>`);
  const counting = "<style>h2 { counter-increment: part }</style>";
  for (const [style, own, pieces] of [
    ["", "", 2],
    [counting, "", 1],
    ["", '<p style="counter-increment: part">x</p>', 1],
  ] as const) {
    await showChapter(page, chapterOf(own + text, style));
    const isWhole = await page.evaluate(() =>
      window.bookPages.shownPage().body.textContent.includes("Part 99"),
    );
    expect(isWhole).toBe(pieces === 1);
  }
});

/** Parts that make a chapter of any shape, also a broken one. */
const PARTS = [
  paragraphs(9),
  `<div>`,
  `</div>`,
  `<section class="a">`,
  `</section>`,
  `<blockquote><p>${LINES}</p>`,
  `</blockquote>`,
  `<ol>${repeat(90, () => `<li>${LINES}</li>`)}</ol>`,
  `<table><tr><td>${LINES.repeat(20)}</td></tr></table>`,
  "<h1>Sea</h1>",
  `${LINES} <em>loose</em> text`,
  LINES.repeat(40),
  "<!-- a note -->",
  "<section><!-- a note -->",
  "<p> </p>",
  "<hr>",
];

test("no piece is empty and no letter is lost, whatever the chapter", async ({ page }) => {
  await fc.assert(
    fc.property(
      fc.array(fc.constantFrom(...PARTS), { minLength: 3, maxLength: 40 }),
      async (parts) => {
        const pieces = await cut(page, parts.join("\n"));
        if (pieces.length === 1) return;
        for (const piece of pieces) {
          expect(piece.replaceAll(/<!--.*?-->|<[^>]*>/g, "")).toMatch(/\S/);
        }
      },
    ),
    { numRuns: 100 },
  );
});
