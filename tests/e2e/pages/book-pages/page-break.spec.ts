// The break of ours before the place of the reader: the page begins with it, or holds it where a table cannot be broken;
// nothing gets lost by it, and it costs few pages and three layouts at most. What the break does to the styles of a book is
// in break-and-styles.spec.ts.
import type { Locator } from "@app/core/contracts";
import { writeLocator } from "@app/core/locator";
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { chapterOf } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

/** Every kind of markup in which a sentence can stand. Its words are numbered, and no two are the same. */
const RICH = ((): string => {
  let next = 0;
  const words = (count: number): string =>
    Array.from({ length: count }, () => `n${String(next++)}`).join(" ");
  const parts = [
    `<h2>${words(4)}</h2><p>${words(60)}</p>`,
    `<p>${words(40)} <em>${words(30)} <b>${words(20)}</b></em> ${words(30)}</p>`,
    `<ol><li>${words(30)}</li><li><p>${words(40)}</p><ul><li>${words(20)}</li></ul></li></ol>`,
    `<blockquote><p>${words(30)}</p><p style="break-inside: avoid">${words(50)}</p></blockquote>`,
    `<div style="break-inside: avoid"><p>${words(40)}<br/> ${words(9)}<br/> ${words(9)}</p></div>`,
    `<table><tr><td>${words(30)}</td><td>${words(20)}</td></tr><tr><td>${words(9)}</td></tr></table>`,
    `<p>${words(80)}</p>`,
  ];
  return chapterOf(parts.join(" ").replaceAll("><", "> <")); // or two words of two blocks would be one
})();
const RICH_TEXT = RICH.replaceAll(/<[^>]*>/g, "");
const RICH_WORDS = RICH_TEXT.match(/\S+/g) ?? [];
/** A browser breaks a row of a table only as a whole, and Firefox a cell not at all. There a page only holds the place. */
const TABLE_WORDS = new Set(/<table>.*<\/table>/.exec(RICH)?.[0].match(/n\d+/g));

/** Where a chapter is opened, and how it looks. */
interface Spot {
  readonly markup?: string;
  readonly place: Locator;
  readonly columnCount: 1 | 2;
  readonly size?: number;
}

const openAt = (page: Page, { markup = RICH, ...how }: Spot): Promise<void> =>
  page.evaluate((opening) => window.bookPages.open(opening), {
    files: { "chapter.xhtml": Buffer.from(markup).toString("base64") },
    chapters: ["chapter.xhtml"],
    ...how,
  });

/** What the break costs in running text and in the boxes below. A table of many rows can cost more (docs/DECISIONS.md, W1-23). */
const MOST_NEW_PAGES = 2;

const countPages = (page: Page): Promise<number> =>
  page.evaluate(() => document.querySelector("foliate-paginator")?.pages ?? 0);

for (const { columnCount, window: size } of [
  { columnCount: 1, window: { width: 412, height: 500 } },
  { columnCount: 2, window: { width: 1_200, height: 400 } },
] as const) {
  test(`wherever the place stands, a window of ${String(columnCount)} begins with it, no word is lost, and the pages are at most ${String(MOST_NEW_PAGES)} more`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await openAt(page, { place: writeLocator(RICH_TEXT, { chapter: 0, offset: 0 }), columnCount });
    const plain = await countPages(page);
    for (let number = 3; number < RICH_WORDS.length; number += 11) {
      const word = RICH_WORDS[number] ?? "";
      const offset = RICH_TEXT.search(new RegExp(`${word}\\b`));
      await openAt(page, { place: writeLocator(RICH_TEXT, { chapter: 0, offset }), columnCount });
      const { first, walked, layouts } = await page.evaluate(async (count) => {
        const { openedPages, plainDress, shownWords, turnToBeginning, walk } = window.bookPages;
        const first = shownWords();
        const layouts = await window.bookPages.countLayouts(
          () => openedPages().wear({ ...plainDress, size: 16, columns: { count, gap: 0 } }), // as it was opened
        );
        await turnToBeginning();
        return { first, walked: (await walk()).flat(), layouts };
      }, columnCount);
      if (TABLE_WORDS.has(word)) expect(first).toContain(word);
      else expect(first[0], `the page that should begin with ${word}`).toBe(word);
      expect(layouts).toBeLessThanOrEqual(3);
      // Not in their order: a row of a table that goes on over the page shows the beginning of each cell first.
      expect(walked.toSorted()).toEqual(RICH_WORDS.toSorted());
      // The page before is shorter, one column can stay empty, and what cannot be broken may not fit where it did.
      expect(await countPages(page)).toBeLessThanOrEqual(plain + MOST_NEW_PAGES);
    }
  });
}

test("the lines before the break stay below the heading, where they were", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 500 });
  const place = writeLocator(RICH_TEXT, { chapter: 0, offset: RICH_TEXT.indexOf("n30 ") });
  await openAt(page, { place, columnCount: 1 });
  const [first, second] = await page.evaluate(async () => {
    await window.bookPages.turnToBeginning();
    return window.bookPages.walk();
  });
  expect(first).toEqual(RICH_WORDS.slice(0, 30));
  expect(second?.[0]).toBe("n30");
});

/** Boxes that make a break hard, each around a text of many pages. */
const HARD_BOXES: readonly (readonly [name: string, around: (text: string) => string])[] = [
  ["a cell", (text) => `<table style="break-inside: avoid"><tr><td>${text}</td></tr></table>`],
  [
    "a cell in a cell",
    (text) => `<table><tr><td><table><tr><td>${text}</td></tr></table></td></tr></table>`,
  ],
  ["a flex box", (text) => `<div style="display: flex"><p>a</p><p>${text}</p></div>`],
  [
    "a box as high as a page",
    (text) => `<div style="break-inside: avoid; padding-top: 80vh">${text}</div>`,
  ],
  ["breaks of its own", (text) => `<div style="break-before: page; margin: 100vh 0">${text}</div>`],
];

for (const [name, around] of HARD_BOXES) {
  test(`at the worst, two low pages of large letters in ${name}, the pages are at most ${String(MOST_NEW_PAGES)} more`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1_200, height: 320 });
    const words = Array.from({ length: 400 }, (_, index) => `w${String(index)}`).join(" ");
    const markup = chapterOf(`<p>before</p> ${around(words)} <p>behind</p>`);
    const text = markup.replaceAll(/<[^>]*>/g, "");
    const countAt = async (offset: number): Promise<number> => {
      await openAt(page, {
        markup,
        place: writeLocator(text, { chapter: 0, offset }),
        columnCount: 2,
        size: 30,
      });
      return countPages(page);
    };
    const plain = await countAt(0);
    for (const word of ["w0", "w1", "w150", "w399", "behind"]) {
      const pages = await countAt(text.search(new RegExp(`${word}\\b`)));
      expect(pages, `at ${word}`).toBeLessThanOrEqual(plain + MOST_NEW_PAGES);
    }
  });
}

test("a text from right to left begins on the right one of two pages with the place", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1_200, height: 400 });
  const words = Array.from({ length: 900 }, (_, index) => `w${String(index)}`).join(" ");
  const markup = chapterOf(`<p>${words}</p>`, "<style>body { direction: rtl }</style>");
  for (const word of ["w100", "w300", "w450", "w600"]) {
    const place = writeLocator(words, { chapter: 0, offset: words.indexOf(`${word} `) });
    await openAt(page, { markup, place, columnCount: 2 });
    expect((await page.evaluate(() => window.bookPages.shownWords()))[0]).toBe(word);
  }
});

test("a text from top to bottom begins with the place, also in a window wider than high", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1_200, height: 400 });
  const words = Array.from({ length: 900 }, (_, index) => `w${String(index)}`).join(" ");
  const markup = chapterOf(`<p>${words}</p>`, "<style>body { writing-mode: vertical-rl }</style>");
  for (const word of ["w100", "w300", "w450", "w600"]) {
    const place = writeLocator(words, { chapter: 0, offset: words.indexOf(`${word} `) });
    await openAt(page, { markup, place, columnCount: 1 });
    expect((await page.evaluate(() => window.bookPages.shownWords()))[0]).toBe(word);
    const walked = await page.evaluate(async () => {
      await window.bookPages.turnToBeginning();
      return window.bookPages.walk();
    });
    expect(walked.flat()).toEqual(words.split(" "));
  }
});

test("a place in a table that is made smaller stays on its page, and no word is lost", async ({
  page,
}) => {
  await page.setViewportSize({ width: 412, height: 500 });
  const row = (number: number): string =>
    `<tr>${Array.from({ length: 12 }, (_, cell) => `<td style="padding: 0 30px">hedgehog${String(number * 12 + cell)}</td>`).join(" ")}</tr>`;
  const table = Array.from({ length: 90 }, (_, number) => row(number)).join(" ");
  const markup = chapterOf(`<p>before</p> <table>${table}</table> <p>behind</p>`);
  const text = markup.replaceAll(/<[^>]*>/g, "");
  const words = text.match(/\S+/g) ?? [];
  for (const word of ["hedgehog0", "hedgehog403", "hedgehog1079", "behind"]) {
    const offset = text.search(new RegExp(`${word}\\b`));
    await openAt(page, {
      markup,
      place: writeLocator(text, { chapter: 0, offset }),
      columnCount: 1,
    });
    expect(await page.evaluate(() => window.bookPages.shownWords())).toContain(word);
    const walked = await page.evaluate(async () => {
      const { turnToBeginning, walk } = window.bookPages;
      await turnToBeginning();
      const isSmaller = window.bookPages.shownPage().querySelector("table")?.style.zoom !== "";
      return { isSmaller, words: (await walk()).flat() };
    });
    expect(walked.isSmaller).toBe(true);
    expect(walked.words.toSorted()).toEqual(words.toSorted());
  }
});
