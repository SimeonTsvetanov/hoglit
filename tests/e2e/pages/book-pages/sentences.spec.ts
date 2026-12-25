// Where a sentence begins in the markup of a chapter: only there can a place be. The sentences of one paragraph are the work of
// core.text, and tested there. And where a line begins, for whoever reads the bare text of a chapter.
import { expect, test } from "../../support/test.ts";
import { chapterOf } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

for (const [what, body, expected] of [
  ["ends with its paragraph", "<p>One</p><p>two</p>", ["One", "two"]],
  ["goes through the markup of a line", "<p>A <b>b.</b> <i>C</i> d.</p>", ["A b. ", "C d."]],
  ["ends before a block in it", "<div>one<p>two</p>three</div>", ["one", "two", "three"]],
  [
    "ends at the edge of a cell",
    "<table><tr><td>one</td><td>two</td></tr></table>",
    ["one", "two"],
  ],
  [
    "goes on behind a line break",
    "<p>To the sea<br>we go.<br>There.</p>",
    ["To the seawe go.", "There."],
  ],
  ["holds a formula", "<p>So <math><mi>x</mi><mo>=</mo></math> is. No.</p>", ["So x= is. ", "No."]],
  ["is known in Bulgarian", "<p>На ул. „Шипка“. Там е.</p>", ["На ул. „Шипка“. ", "Там е."]],
  ["may have the sign of a line end", "<p>A\u2028b. C.</p>", ["A\u2028b. ", "C."]],
] as const) {
  test(`a sentence ${what}`, async ({ page }) => {
    const found = await page.evaluate(
      (html) => window.bookPages.cutIntoSentences(html),
      chapterOf(body),
    );
    expect(found).toEqual(expected);
  });
}

for (const [what, body, expected] of [
  ["with its paragraph", "<p>One</p><p>two</p>", ["One", "two"]],
  ["behind a line break", "<p>To the sea<br>we go.</p>", ["To the sea", "we go."]],
  ["with a block in a block, and behind it", "<div>a<p>b</p>c</div>", ["a", "b", "c"]],
  ["with a cell", "<table><tr><td>one</td><td>two</td></tr></table>", ["one", "two"]],
  ["and not with the markup in it", "<p>A <b>b.</b> <i>C</i> d.</p>", ["A b. C d."]],
  ["and not at an empty paragraph", "<p>One</p><p></p><p>two</p>", ["One", "two"]],
] as const) {
  test(`a line of the text begins ${what}`, async ({ page }) => {
    const { text, lines, isThatOfPages } = await page.evaluate(
      (html) => window.bookPages.readText(html),
      chapterOf(body),
    );
    expect(lines.map((start, index) => text.slice(start, lines[index + 1]))).toEqual(expected);
    expect(isThatOfPages).toBe(true);
  });
}
