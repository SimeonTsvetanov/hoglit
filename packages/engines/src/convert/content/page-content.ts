// A book of fixed pages as content: a comic gives its pages as pictures, a PDF gives the text of its pages as one flowing book.
import type { FixedPages, Outline, Publication, Result } from "@app/core/contracts";
import type { BookNature } from "@app/core/convert";
import { type BookElement, element, isGap, textIn } from "../tree/node.ts";
import { tidyChapter } from "../tree/tidy-chapter.ts";
import type { BookContent, Chapter, ContentsLine } from "./book-content.ts";
import type { Reading } from "./first-look.ts";

/** The name under which the shelf of pictures finds a page of the book. */
export const pageName = (page: number): string => `page ${String(page)}`;
const PAGE_NAME = /^page (\d+)$/;

/** Returns the number of the page of that name, or `undefined` for the name of another picture. */
export function pageOf(name: string): number | undefined {
  const [, number] = PAGE_NAME.exec(name) ?? [];
  return number === undefined ? undefined : Number(number);
}

/** A PDF of a scan has a letter here and there. Below so many for a page it is a book of pictures. */
const LETTERS_OF_A_PAGE = 40;

/** Says whether a book can become a text or only pictures. */
export function natureOf(
  { fixedPages, chapterCount }: Pick<Publication, "fixedPages" | "chapterCount">,
  { chapters }: Pick<Outline, "chapters">,
): BookNature {
  if (fixedPages === undefined) return "text";
  const letters = chapters.reduce((sum, { characters }) => sum + characters, 0);
  return letters / chapterCount < LETTERS_OF_A_PAGE ? "pictures" : "text";
}

type FixedBook = Publication & { readonly fixedPages: FixedPages };

const aboutOf = ({ title, authors, language, series }: Publication): BookContent["about"] => ({
  title,
  authors,
  language,
  series,
});

const linesOf = (
  { contents }: Outline,
  chapterOf: (page: number) => number,
): readonly ContentsLine[] => {
  let above = -1;
  return contents.flatMap(({ title, depth, chapter }) => {
    const shown = title.replaceAll(/\s+/g, " ").trim();
    if (shown === "") return [];
    above = Math.min(depth, above + 1);
    return [{ title: shown, depth: above, chapter: chapterOf(chapter), id: undefined }];
  });
};

/** Each page is a chapter with one picture. */
export function readPictures(book: FixedBook, outline: Outline): BookContent {
  return {
    about: aboutOf(book),
    cover: pageName(0),
    beginsWithPicture: true,
    direction: book.fixedPages.direction,
    chapterCount: book.chapterCount,
    pictureCount: book.chapterCount,
    contents: linesOf(outline, (page) => page),
    goalOf: () => undefined,
    loadChapter: (chapter) =>
      Promise.resolve({ ok: true, value: { body: pagePicture(chapter), styles: [] } }),
  };
}

const pagePicture = (page: number): BookElement => {
  const attributes = new Map([
    ["data-picture", pageName(page)],
    ["alt", String(page + 1)],
  ]);
  const box = new Map([["style", "text-align:center;margin:0;text-indent:0"]]);
  return element("body", [element("div", [element("img", [], attributes)], box)]);
};

/** Without contents so many pages make a chapter. */
const PAGES_OF_A_CHAPTER = 25;

/** Joins the pages into chapters as the contents name them. The text of a PDF has a few megabytes at most, and stays in memory. */
export async function readFlow(
  book: FixedBook,
  outline: Outline,
  { onChapter, signal }: Reading,
): Promise<Result<BookContent | undefined>> {
  const pages: (readonly string[])[] = [];
  for (let page = 0; page < book.chapterCount && !signal.aborted; page += 1) {
    const read = await book.loadChapter(page);
    if (!read.ok) return read;
    pages.push(paragraphsOf(tidyChapter(read.value.html)));
    onChapter(page + 1, book.chapterCount);
  }
  if (signal.aborted) return { ok: true, value: undefined };
  const starts = findStarts(outline, book.chapterCount);
  const clean = dropRunningLines(pages);
  const chapters = starts.map((from, index) => joinPages(clean.slice(from, starts[index + 1])));
  const contents = linesOf(outline, (page) => starts.findLastIndex((from) => from <= page));
  return {
    ok: true,
    value: {
      about: aboutOf(book),
      cover: pageName(0),
      beginsWithPicture: false,
      direction: "ltr",
      chapterCount: chapters.length,
      pictureCount: 0,
      contents,
      goalOf: () => undefined,
      loadChapter: (chapter) =>
        Promise.resolve({ ok: true, value: chapterOf(chapters[chapter] ?? []) }),
    },
  };
}

/** Lists the pages on which a chapter begins, the first one among them. */
function findStarts({ contents }: Outline, pageCount: number): readonly number[] {
  const named = contents.map(({ chapter }) => chapter);
  const all =
    named.length > 0
      ? [0, ...named]
      : Array.from(
          { length: Math.ceil(pageCount / PAGES_OF_A_CHAPTER) },
          (_, index) => index * PAGES_OF_A_CHAPTER,
        );
  return [...new Set(all)].sort((one, other) => one - other);
}

const paragraphsOf = (body: BookElement): readonly string[] =>
  body.content
    .map((node) => (typeof node === "string" ? node : textIn(node)))
    .filter((text) => !isGap(text))
    .map((text) => text.trim());

const chapterOf = (paragraphs: readonly string[]): Chapter => ({
  body: element(
    "body",
    paragraphs.map((text) => element("p", [text])),
  ),
  styles: [],
});

/** A line at the edge of a page counts as one that runs along when it stands on so many pages. */
const FEWEST_REPEATS = 3;
/** The number of the page differs from page to page. */
const keyOf = (line: string): string => line.replaceAll(/\d+/g, "#").toLowerCase();
const NUMBER_ONLY = /^[\s\-–—.|]*(?:\d+|[ivxlc]+)[\s\-–—.|]*$/i;

/** Takes away the number of the page and the title above it, which would stand in the middle of a sentence. */
export function dropRunningLines(
  pages: readonly (readonly string[])[],
): readonly (readonly string[])[] {
  const counts = new Map<string, number>();
  for (const page of pages) {
    for (const line of new Set([page[0], page.at(-1)])) {
      if (line !== undefined) counts.set(keyOf(line), (counts.get(keyOf(line)) ?? 0) + 1);
    }
  }
  const runs = (line: string | undefined): boolean =>
    line !== undefined &&
    line.length < 100 &&
    (NUMBER_ONLY.test(line) || (counts.get(keyOf(line)) ?? 0) >= FEWEST_REPEATS);
  return pages.map((page) => {
    const from = runs(page[0]) ? 1 : 0;
    const to = page.length > from && runs(page.at(-1)) ? page.length - 1 : page.length;
    return page.slice(from, to);
  });
}

const ENDS_SENTENCE = /[.!?…:;"”“»'’)\]*]$/;

/** Joins what the end of a page has cut: a paragraph whose last line does not end a sentence, and a word cut in two. */
export function joinPages(pages: readonly (readonly string[])[]): readonly string[] {
  const joined: string[] = [];
  for (const page of pages) {
    for (const [index, paragraph] of page.entries()) {
      const last = joined.at(-1);
      const goesOn =
        index === 0 &&
        last !== undefined &&
        !ENDS_SENTENCE.test(last) &&
        /^\p{Ll}/u.test(paragraph);
      if (!goesOn) joined.push(paragraph);
      else if (/\p{L}[-\u00AD]$/u.test(last)) {
        joined[joined.length - 1] = last.slice(0, -1) + paragraph;
      } else joined[joined.length - 1] = `${last} ${paragraph}`;
    }
  }
  return joined;
}

/** Says whether a book has fixed pages. */
export const isFixed = (book: Publication): book is FixedBook => book.fixedPages !== undefined;
