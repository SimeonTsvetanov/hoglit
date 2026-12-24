// Pages that would never end. When one of these tests goes red, the browser is filling the memory, so each closes its page
// after a few seconds instead of waiting for its answer.
import { expect, type Page, test } from "@playwright/test";
import * as fc from "fast-check";
import { showChapter } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

/** A chapter of a few words is there in less than a tenth of a second. A computer with much to do gets fifty times that. */
const LONGEST_MS = 5_000;

test.beforeEach(async ({ page }) => {
  await openPage(page, { hasPolicy: true });
});

/** Shows a chapter, and throws with its markup when its pages do not come to an end. */
async function expectAnEnd(page: Page, body: string, style = ""): Promise<void> {
  const markup = `<html><head><style>${style}</style></head><body>${body}</body></html>`;
  const guard = setTimeout(() => void page.close(), LONGEST_MS);
  try {
    await showChapter(page, markup);
  } catch (cause: unknown) {
    throw new Error(`The pages of this chapter never end: ${markup}`, { cause });
  } finally {
    clearTimeout(guard);
  }
}

const TALL = '<span style="line-height: 300vh">a</span>';

/** Each made as small as it can be. Laid out as it stands here, none ends in Chromium, or only after 66,000 pages. */
const ENDLESS: readonly (readonly [what: string, body: string, style?: string])[] = [
  ["a padding higher than the page", '<table style="padding-top: 100vh"><tr><td>a</table>'],
  [
    "the same in a sheet, on an element that is no table",
    "<div>a</div>",
    "div { display: table; padding: 2000px !important }",
  ],
  ["a border as high", '<table style="border-block-start: 100vh solid"><tr><td>a</table>'],
  ["a border in an old attribute", '<table border="2000"><tr><td>a</table>'],
  [
    "a gap as high",
    '<table style="border-spacing: 0 100vh; caption-side: bottom"><caption></caption><thead style="break-inside: avoid"><td></table>',
  ],
  [
    "such a gap in an old attribute",
    '<table cellspacing="2000" style="caption-side: bottom"><caption></caption><thead style="break-inside: avoid"><td></table>',
  ],
  [
    "a border of a cell",
    '<table style="border-collapse: collapse"><tr><td style="border: 300vh solid">a</table>',
  ],
  [
    "a part of a table that holds more than its height",
    `<table><tbody style="height: 1em !important"><tr><td>${TALL}</table>`,
  ],
  [
    "a part of a table that may not be so high",
    `<table><tbody style="max-height: 1em !important"><tr><td>${TALL}</table>`,
  ],
  [
    "the same in an old attribute",
    `<table><thead height="5"><tr><td>${TALL}</thead><tr><td>a</table>`,
  ],
  [
    "an element that is made into such a part",
    '<table><tr style="line-height: 100vh"><td><p style="display: table-footer-group; height: 1em">a</p></table>',
  ],
  [
    "a height that follows from a width",
    '<table><thead style="aspect-ratio: 1"><tr><th style="aspect-ratio: 1 / 100; display: inline-block">a b c</table>',
  ],
  [
    "columns of the book's own, lower than its table",
    '<div style="column-width: 100px; height: 20px"><table style="padding-top: 40px"><tr><td>a</table></div>',
  ],
  [
    "a table in a flexible box",
    '<div style="display: flex"><table><thead style="display: table-caption"><th style="line-height: 50vh">a b c d e</table></div>',
  ],
  [
    "a table in a grid, on an element that a sheet speaks of",
    '<div><table><caption>a b c d e</caption><th style="writing-mode: vertical-lr; height: 120%"></table></div>',
    "div { display: inline-grid !important }",
  ],
  [
    "a length under a name of the book",
    '<table style="--high: 100vh; padding: var(--high)"><tr><td>a</table>',
  ],
  ["a length that is made bigger", '<table style="zoom: 5; padding-top: 40vh"><tr><td>a</table>'],
];

for (const [what, body, style] of ENDLESS) {
  test(`comes to an end with ${what}`, async ({ page }) => {
    await expectAnEnd(page, body, style);
    const length = await page.evaluate(() => {
      const { scrollWidth, scrollHeight } = window.bookPages.shownPage().documentElement;
      return Math.max(scrollWidth, scrollHeight);
    });
    expect(length, "of all pages behind each other").toBeLessThan(20_000);
  });
}

test("leaves an ordinary table as the book has it", async ({ page }) => {
  const style = "table { padding: 1em 2em; border: 3px solid; margin: 1em auto -4px }";
  await expectAnEnd(page, '<table border="1"><tr><td>a</td></tr></table>', style);
  const shown = await page.evaluate(() => {
    const table = window.bookPages.shownPage().querySelector("table");
    if (table === null) return undefined;
    const { padding, borderTopWidth, marginTop, marginBottom } = getComputedStyle(table);
    return { padding, borderTopWidth, marginTop, marginBottom };
  });
  expect(shown).toEqual({
    padding: "16px 32px",
    borderTopWidth: "3px",
    marginTop: "16px",
    marginBottom: "-4px",
  });
});

const LENGTHS = ["0", "1em", "50vh", "100vh", "300vh", "2000px", "120%"];
const TAKE_LENGTH =
  `padding-top padding-bottom border-top-width border-bottom-width border-spacing margin-top margin-bottom
  height min-height max-height font-size line-height text-indent row-gap column-width width top`.split(
    /\s+/,
  );
const OTHERS = [
  "border-style: solid",
  "border-collapse: collapse",
  "box-sizing: border-box",
  "box-decoration-break: clone",
  "break-inside: avoid",
  "break-before: column",
  "break-after: always",
  "float: left",
  "position: sticky",
  "columns: 2",
  "column-span: all",
  "aspect-ratio: 1 / 100",
  "zoom: 5",
  "caption-side: bottom",
  "writing-mode: vertical-rl",
  ..."table inline-table flex grid inline-block table-cell table-row table-caption table-header-group table-footer-group contents"
    .split(" ")
    .map((display) => `display: ${display}`),
];
const anyStyle = fc
  .array(
    fc.oneof(
      fc
        .tuple(fc.constantFrom(...TAKE_LENGTH), fc.constantFrom(...LENGTHS))
        .map(([property, length]) => `${property}: ${length}`),
      fc.constantFrom(...OTHERS),
    ),
    { maxLength: 3 },
  )
  .map((declarations) => declarations.join("; "));

/** Makes an element with any style around what stands in it. */
const boxOf = (names: readonly string[], inside: fc.Arbitrary<string>): fc.Arbitrary<string> =>
  fc
    .tuple(fc.constantFrom(...names), anyStyle, inside)
    .map(([name, style, text]) => `<${name} style="${style}">${text}</${name}>`);

/** Makes a table, and in some of its cells another one. */
function tableOf(levels: number): fc.Arbitrary<string> {
  const word = fc.constant("a b c");
  const inCell = [word, boxOf(["div", "p", "ul", "fieldset"], word)];
  if (levels > 1) inCell.push(tableOf(levels - 1));
  const row = boxOf(["tr"], boxOf(["td", "th"], fc.oneof(...inCell)));
  const parts = fc.array(boxOf(["thead", "tbody", "tfoot"], row), { minLength: 1, maxLength: 2 });
  return boxOf(
    ["table"],
    parts.map((all) => all.join("")),
  );
}

test("comes to an end with any table in any style", async ({ page }) => {
  await fc.assert(
    fc.property(tableOf(2), async (table) => {
      await expectAnEnd(page, table);
    }),
    // The first one that never ends takes the page with it, so there is nothing to make smaller with.
    { numRuns: 100, endOnFailure: true },
  );
});
