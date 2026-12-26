// What the engine for EPUB says of a chapter is true in a real browser, which reads its HTML by rules of its own, and saying
// it stops nobody. The spec asks the browser; the same questions without one: packages/engines/src/formats/epub/chapters.test.ts.
import * as fc from "fast-check";
import { countCharacters } from "@app/core/text";
import { packBook, readBook, SOUND_BOOKS } from "@app/samples";
import { bodyOf, chapterOf, textOfBody } from "@app/engines/books/kit";
import { openChapters } from "../../../../packages/engines/src/formats/epub/test/open-made.ts";
import { randomChapter } from "../../../../packages/engines/src/formats/epub/test/random-chapters.ts";
import { expect, test } from "../../support/test.ts";
import type { SeenChapter } from "./page.ts";

const asText = (book: Uint8Array): string => Buffer.from(book).toString("base64");

/** Fails when the browser finds another text in a chapter than the engine has written and counted. */
function expectSameText({ html, counted, text }: SeenChapter): void {
  expect(text).toBe(textOfBody(bodyOf({ html })));
  expect(countCharacters(text)).toBe(counted);
}

test.beforeEach(({ page }) => page.goto("/epub/"));

for (const name of [...SOUND_BOOKS, "hostile"] as const) {
  test(`the browser finds the text in ${name} that was counted`, async ({ page }) => {
    const chapters = await page.evaluate(
      (book) => window.readChapters(book),
      asText(readBook(name)),
    );
    expect(chapters.length).toBeGreaterThan(0);
    chapters.forEach(expectSameText);
  });
}

test("the browser finds the text that was counted in a thousand chapters of random markup", async ({
  page,
}) => {
  // The same chapters each time. For others, change the seed.
  const texts = await fc.sample(randomChapter, { numRuns: 1000, seed: 18 });
  const chapters = texts.map((_, index) => `c${String(index)}.xhtml`);
  const lines = chapters.map((name) => `<item id="${name}" href="${name}"/>`).join("");
  const spine = chapters.map((name) => `<itemref idref="${name}"/>`).join("");
  const files = new Map([
    ["META-INF/container.xml", '<rootfile full-path="book.opf"/>'],
    ["book.opf", `<manifest>${lines}</manifest><spine>${spine}</spine>`],
    ...texts.map((text, index) => [chapters[index] ?? "", text] as const),
  ]);
  const encoder = new TextEncoder();
  const book = packBook(new Map([...files].map(([path, text]) => [path, encoder.encode(text)])));
  const seen = await page.evaluate((one) => window.readChapters(one), asText(book));
  expect(seen).toHaveLength(texts.length);
  seen.forEach(expectSameText);
});

test("a style that an element leaves open takes no rule from the next one", async ({ page }) => {
  const pieces = [
    "a:b",
    ";",
    "'",
    "\\",
    "(",
    ")",
    "[",
    "]",
    "url(",
    "/*",
    "*/",
    "\n",
    "@import",
    "<!--",
    "c",
  ];
  const styles = await fc.sample(fc.string({ unit: fc.constantFrom(...pieces), maxLength: 8 }), {
    numRuns: 1000,
    seed: 18,
  });
  const body = styles.map(
    (style, index) => `<p style="${style}"/><p style="width:${String(index)}px"/>`,
  );
  const chapter = await chapterOf(await openChapters({ "a.xhtml": body.join("") }));
  const rules = await page.evaluate((css) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    return Array.from(sheet.cssRules, ({ cssText }) => cssText);
  }, chapter.styles.join("\n"));
  const kept = new Set(rules.map((rule) => /\{ width: (\d+)px; \}$/.exec(rule)?.[1]));
  expect(styles.filter((_, index) => !kept.has(String(index)))).toEqual([]);
});

test("the style of an element wins over a rule of the book for its id", async ({ page }) => {
  const source =
    '<style>#map #sea { width: 10px }</style><div id="map"><p id="sea" style="width:99px">x</p></div>';
  const { html, styles } = await chapterOf(await openChapters({ "a.xhtml": source }));
  await page.setContent(html);
  await page.evaluate((css) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    document.adoptedStyleSheets = [sheet];
  }, styles.join("\n"));
  await expect(page.locator("#sea")).toHaveCSS("width", "99px");
});

test("opening, counting and reading the longest sample leaves no work over 50 ms", async ({
  page,
}) => {
  const book = asText(readBook("walden-economy"));
  const runs: number[] = [];
  // The best of five: another program on this computer can only make a run longer.
  for (let run = 0; run < 5; run += 1) {
    runs.push(await page.evaluate((one) => window.measureLongestWork(one), book));
  }
  const seen = `five runs: ${runs.map((ms) => ms.toFixed(1)).join(", ")} ms`;
  expect(Math.min(...runs), seen).toBeLessThan(50);
});
