// The break of ours before the place, and the styles of a book: it works on every kind of box, and changes none.
import { writeLocator } from "@app/core/locator";
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { chapterOf, wordsFrom } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

test.use({ viewport: { width: 412, height: 500 } });
test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

/** What a book does with its paragraphs. */
interface Book {
  /** The rules for its blocks. The one with which the page shall begin has the id "place". */
  readonly style: string;
  readonly block?: string;
  readonly columnCount?: 1 | 2;
}

/** Opens thirty blocks of 40 numbered words at the first word of the twelfth, which begins on no page by itself. */
async function openAtBlock(
  page: Page,
  { style, block = "p", columnCount = 1 }: Book,
): Promise<void> {
  const blocks = Array.from({ length: 30 }, (_, index) => {
    const id = index === PLACE / 40 ? ' id="place"' : "";
    return `<${block}${id}>${wordsFrom(index * 40, 40)}</${block}>`;
  });
  const markup = chapterOf(blocks.join(" "), `<style>${style}</style>`);
  const text = markup.replaceAll(/<style>.*<\/style>|<[^>]*>/g, "");
  await page.evaluate((opening) => window.bookPages.open(opening), {
    files: { "one.xhtml": Buffer.from(markup).toString("base64") },
    chapters: ["one.xhtml"],
    place: writeLocator(text, { chapter: 0, offset: text.indexOf(` ${String(PLACE)} `) + 1 }),
    columnCount,
  });
}
/** The number of the word with which the page shall begin. */
const PLACE = 480;

const firstWord = (page: Page): Promise<string | undefined> =>
  page.evaluate(() => window.bookPages.shownWords()[0]);

for (const [style, block] of [
  ["p { display: inline }", "p"],
  ["li { display: inline }", "li"],
  ["div { display: inline-block }", "div"],
  ["p { display: contents }", "p"],
] as const) {
  test(`the page begins with the place when the book says ${style}`, async ({ page }) => {
    await openAtBlock(page, { style, block });
    expect(await firstWord(page)).toBe(String(PLACE));
  });
}

test("the paragraph at the top of the page is still the neighbour of the one before", async ({
  page,
}) => {
  await openAtBlock(page, { style: "p + p { padding-left: 50px }" });
  expect(await firstWord(page)).toBe(String(PLACE));
  const padding = await page.evaluate(() => {
    const place = window.bookPages.shownPage().querySelector("#place");
    return place && getComputedStyle(place).paddingLeft;
  });
  expect(padding).toBe("50px");
});

/** Returns how many pages behind the shown one the place begins, and how far below the top of it. */
const placeBox = (page: Page): Promise<{ readonly pagesBehind: number; readonly top: number }> =>
  page.evaluate(() => {
    const paginator = document.querySelector("foliate-paginator");
    const box = window.bookPages.shownPage().querySelector("#place")?.getClientRects()[0];
    if (box === undefined || paginator === null) throw new Error("The place has no box.");
    return { pagesBehind: paginator.pageAt(box) - paginator.page, top: box.top };
  });

test("a box comes along with the text with which it begins", async ({ page }) => {
  await openAtBlock(page, { style: "section { padding-top: 40px }", block: "section" });
  expect(await firstWord(page)).toBe(String(PLACE));
  expect(await placeBox(page)).toEqual({ pagesBehind: 0, top: 0 });
});

test("the space above a paragraph is left out at the top of the page", async ({ page }) => {
  await openAtBlock(page, { style: "p { margin-top: 3em }" });
  expect(await placeBox(page)).toEqual({ pagesBehind: 0, top: 0 });
});

for (const [what, block, style] of [
  ["in a p", "p", ""],
  ["in a span", "span", ""],
  ["also when its first letters hang out", "p", "p { text-indent: -2em; margin-left: 0 }"],
] as const) {
  test(`twenty new sizes in a row leave the place on the first of two pages, ${what}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1_200, height: 400 });
    await openAtBlock(page, { style, block, columnCount: 2 });
    const shares = await page.evaluate(async () => {
      const { openedPages, plainDress, shownPage } = window.bookPages;
      const { size = 0 } = document.querySelector("foliate-paginator") ?? {};
      const shares: number[] = [];
      for (let count = 0; count < 20; count += 1) {
        const dress = { ...plainDress, columns: { count: 2, gap: 0 } } as const;
        await openedPages().wear({ ...dress, size: 12 + ((count * 7) % 20) });
        const left = shownPage().querySelector("#place")?.getClientRects()[0]?.left ?? NaN;
        shares.push((left % size) / size);
      }
      return shares;
    });
    expect(shares.filter((share) => !(share < 0.5))).toEqual([]);
  });
}
