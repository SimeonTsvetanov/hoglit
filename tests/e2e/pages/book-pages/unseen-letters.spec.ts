// The place of the reader among letters that nobody sees, or not where they belong: hidden by the book, without a width, or
// sticking out of the page. A page cannot begin with such a letter, so it must not lead the reader away either.
import type { Locator } from "@app/core/contracts";
import { roughPlace } from "@app/core/contracts/kit";
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { chapterOf } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

test.use({ viewport: { width: 412, height: 915 } });
test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

const pack = (markup: string): Record<string, string> => ({
  "one.xhtml": Buffer.from(markup).toString("base64"),
});

/**
 * Paragraphs whose words tell where they stand: "p7w0 p7w1 … p7w29." is the eighth. `head` stands in front of each, and `name`
 * in the place of the "p".
 */
const paragraphs = (count: number, head = "", name = "p"): string =>
  Array.from({ length: count }, (_, paragraph) => {
    const words = Array.from(
      { length: 30 },
      (_, word) => `${name}${String(paragraph)}w${String(word)}`,
    );
    return `<p>${head}${words.join(" ")}.</p>`;
  }).join("");

/** One moment at which the page should begin with the place. */
interface Seen {
  readonly place: Locator;
  readonly words: readonly string[];
}

/** Turns twelve times, each time into a new size, and then opens the book anew at every place that was told. */
const wearAndReopen = (page: Page, markup: string): Promise<readonly Seen[]> =>
  page.evaluate(
    async (opening) => {
      const { open, openedPages, plainDress, shownWords } = window.bookPages;
      const seen: Seen[] = [];
      const look = (): void => {
        seen.push({ place: openedPages().shown().place, words: shownWords() });
      };
      await open(opening);
      for (let count = 0; count < 12; count += 1) {
        await openedPages().turn("forward");
        await openedPages().wear({ ...plainDress, size: [22, 13, 28, 16][count % 4] ?? 0 });
        look();
      }
      for (const { place } of [...seen]) {
        await open({ ...opening, place });
        look();
      }
      return seen;
    },
    { files: pack(markup), chapters: ["one.xhtml"] },
  );

const paragraphOf = (word = ""): string => /^[a-z]+\d+/.exec(word)?.[0] ?? "";
const wordOf = ({ around }: Locator): string => /^\S+/.exec(around.after)?.[0] ?? "";
/** Without the characters that have no width, which stand in the word of the page and not in the place. */
const readable = (word = ""): string => word.replaceAll(/[\u00ad\u200b]/g, "");

for (const [what, head] of [
  ["a number that a style hides", '<span class="number">7</span>'],
  ["a number that an attribute hides", '<a hidden="">7</a>'],
  ["a space without width", "\u200b"],
  ["a soft hyphen", "\u00ad"],
] as const) {
  test(`${what} before every paragraph is no place, and every size begins right`, async ({
    page,
  }) => {
    const style = "<style>.number { display: none }</style>";
    const seen = await wearAndReopen(page, chapterOf(paragraphs(60, head), style));
    expect(seen.map(({ words }) => readable(words[0]))).toEqual(
      seen.map(({ place }) => wordOf(place)),
    );
    // Or no place would have been the head of a paragraph.
    expect(seen.some(({ place }) => wordOf(place).endsWith("w0"))).toBe(true);
  });
}

for (const [which, direction] of [
  ["a paragraph", "horizontal-tb"],
  ["a paragraph from top to bottom", "vertical-rl"],
] as const) {
  test(`${which} whose first word sticks out of the page takes no turn back`, async ({ page }) => {
    const style = `<style>body { writing-mode: ${direction} } p { text-indent: -4em; margin-left: 0; margin-top: 0 }</style>`;
    const seen = await wearAndReopen(page, chapterOf(paragraphs(60), style));
    expect(seen.map(({ words }) => paragraphOf(words[0]))).toEqual(
      seen.map(({ place }) => paragraphOf(wordOf(place))),
    );
    expect(seen.some(({ place }) => wordOf(place).endsWith("w0"))).toBe(true);
  });
}

const NUMBER = '<span class="number">7</span> ';
/** The first word of the text itself: the number before it can lie elsewhere. */
const wordBehindNumber = ({ around }: Locator): string =>
  /^(?:7\s*)?(\S+)/.exec(around.after)?.[1] ?? "";
const firstOfText = (words: readonly string[]): string | undefined =>
  words.find((word) => word !== "7");

const AT_THE_END = ".number { position: absolute; right: 1% }";
const ON_THE_PAGE_BEHIND = ".number { float: right; margin-right: -3em }";
const BETWEEN_PARAGRAPHS = paragraphs(60).replaceAll("<p>", '<div class="number">7</div><p>');

for (const [what, style, text] of [
  ["at the end of the chapter", AT_THE_END, paragraphs(60, NUMBER)],
  ["there from between two paragraphs", AT_THE_END, BETWEEN_PARAGRAPHS],
  ["on the page behind", ON_THE_PAGE_BEHIND, paragraphs(60, NUMBER)],
  [
    "in the margin from the middle of a paragraph",
    "p { position: relative } .number { position: absolute; left: -2em }",
    paragraphs(60).replaceAll("w12 ", `w12. ${NUMBER}`),
  ],
] as const) {
  test(`a number that the book puts ${what} does not take the reader along`, async ({ page }) => {
    const seen = await wearAndReopen(page, chapterOf(text, `<style>${style}</style>`));
    expect(seen.map(({ words }) => firstOfText(words))).toEqual(
      seen.map(({ place }) => wordBehindNumber(place)),
    );
    // Or a reader who never leaves the first pages would pass.
    expect(seen.some(({ words }) => firstOfText(words)?.startsWith("p4"))).toBe(true);
  });
}

/** Turns to the end of the chapter, and then into a new size. */
const wearAtEnd = (page: Page, markup: string): Promise<readonly [onLastPage: Seen, worn: Seen]> =>
  page.evaluate(
    async (opening) => {
      const { open, openedPages, plainDress, shownWords } = window.bookPages;
      const look = (): Seen => ({ place: openedPages().shown().place, words: shownWords() });
      await open(opening);
      for (let isEnd = false; !isEnd;) {
        const turned = await openedPages().turn("forward");
        if (!turned.ok) throw new Error(turned.error.code);
        ({ isEnd } = turned.value);
      }
      const onLastPage = look();
      await openedPages().wear({ ...plainDress, size: 24 });
      return [onLastPage, look()];
    },
    { files: pack(markup), chapters: ["one.xhtml"] },
  );

for (const [where, text] of [
  ["inside", paragraphs(60, NUMBER)],
  ["between", BETWEEN_PARAGRAPHS],
] as const) {
  test(`a last page that holds all numbers from ${where} the paragraphs has its place in the text`, async ({
    page,
  }) => {
    // With `top`, because without it each browser puts them at another height, and WebKit most of them below the page.
    const style = `${AT_THE_END} .number { top: 0 }`;
    const [{ words, place }] = await wearAtEnd(page, chapterOf(text, `<style>${style}</style>`));
    expect(words.filter((word) => word === "7")).toHaveLength(60);
    expect(paragraphOf(wordBehindNumber(place))).toBe(paragraphOf(firstOfText(words)));
  });
}

test("a last page with nothing but such numbers leaves the place where it was", async ({
  page,
}) => {
  const markup = chapterOf(paragraphs(60, NUMBER), `<style>${ON_THE_PAGE_BEHIND}</style>`);
  const [{ words, place }, worn] = await wearAtEnd(page, markup);
  expect(firstOfText(words)).toBeUndefined(); // or the page would not be the one that is meant
  expect(wordBehindNumber(place)).toMatch(/^p5\d/);
  expect(firstOfText(worn.words)).toBe(wordBehindNumber(place));
});

test("a heading that the book lays over the first page keeps the room that the text leaves for it", async ({
  page,
}) => {
  const style =
    "<style>h1 { position: absolute; top: 0; margin: 0 } h1 + p { margin-top: 200px }</style>";
  const chapter = (name: string): string =>
    Buffer.from(chapterOf(`<h1>7</h1>${paragraphs(20, "", name)}`, style)).toString("base64");
  const files = { "one.xhtml": chapter("a"), "two.xhtml": chapter("b") };
  const tops = await page.evaluate(
    async (opening) => {
      const { open, openedPages, plainDress, shownPage } = window.bookPages;
      const topOfText = (): number =>
        shownPage().querySelector("p")?.getBoundingClientRect().top ?? 0;
      await open(opening);
      while (!shownPage().body.textContent.includes("b0w0")) await openedPages().turn("forward");
      const seen = [topOfText()];
      await openedPages().wear({ ...plainDress, size: 24 });
      seen.push(topOfText());
      await open({ ...opening, place: openedPages().shown().place });
      return [...seen, topOfText()];
    },
    { files, chapters: ["one.xhtml", "two.xhtml"] },
  );
  // Where the text begins with its room above it, and not at the upper edge, over the heading.
  for (const top of tops) expect(top).toBeGreaterThanOrEqual(200);
});

test("a place in a text that the book hides opens on a page near it", async ({ page }) => {
  const [before, hidden, behind] = ["before", "hidden", "behind"].map((name) =>
    paragraphs(10, "", name),
  );
  const markup = chapterOf(`${before ?? ""}<div hidden="">${hidden ?? ""}</div>${behind ?? ""}`);
  const { words, place } = await page.evaluate(
    async (opening) => {
      const { open, openedPages, shownWords } = window.bookPages;
      await open(opening);
      return { words: shownWords(), place: openedPages().shown().place };
    },
    { files: pack(markup), chapters: ["one.xhtml"], place: roughPlace(0, 0.5) },
  );
  // The hidden part lies between "before9" and "behind0", and a page holds seven paragraphs.
  expect(words.join(" ")).toMatch(/before9|behind[01]w/);
  expect(words).not.toContain("before0w0");
  expect(paragraphOf(wordOf(place))).toBe(paragraphOf(words[0]));
});

test("a place that is asked for while the host is hidden is not lost", async ({ page }) => {
  const markup = chapterOf(paragraphs(60));
  const text = markup.replaceAll(/<[^>]*>/g, "");
  await page.evaluate((opening) => window.bookPages.open(opening), {
    files: pack(markup),
    chapters: ["one.xhtml"],
  });
  const told = await page.evaluate(
    async (place) => {
      const { openedPages } = window.bookPages;
      const host = document.querySelector("main");
      host?.toggleAttribute("hidden", true);
      await new Promise((resolve) => setTimeout(resolve, 100)); // the engine hears of a new size with the next frame
      await openedPages().goTo(place);
      const told = openedPages().shown().place;
      host?.toggleAttribute("hidden", false);
      return told;
    },
    roughPlace(0, text.indexOf("p25w0") / text.length),
  );
  expect(wordOf(told)).toMatch(/^p2[45]w/);
  await expect
    .poll(async () => (await page.evaluate(() => window.bookPages.shownWords()))[0])
    .toBe(wordOf(told));
});
