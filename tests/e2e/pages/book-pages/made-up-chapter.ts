// Runs in Node: a sample of one chapter that a spec writes itself, for what no book on the shelf shows.
import type { Page } from "@playwright/test";
import type { SampleFiles } from "./sample-files.ts";

const PATH = "chapter.xhtml";

/** Shows a chapter through the door of the module, as the app does. */
export async function showChapter(
  page: Page,
  markup: string,
  others: SampleFiles = {},
): Promise<void> {
  const files = { ...others, [PATH]: Buffer.from(markup).toString("base64") };
  await page.evaluate((opening) => window.bookPages.open(opening), { files, chapters: [PATH] });
}

/** How wide each of the {@link dotFiles} is in pixels, unless a spec wants another width: more than a phone has. */
export const DOT_WIDTH = 900;

/** Makes simple pictures, each a file of its own. */
export function dotFiles(count: number, width = DOT_WIDTH): SampleFiles {
  const dot = `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String((width * 2) / 3)}"><circle r="${String(width / 3)}"/></svg>`;
  const packed = Buffer.from(dot).toString("base64");
  return Object.fromEntries(
    Array.from({ length: count }, (_, index) => [`dot-${String(index)}.svg`, packed]),
  );
}

/** Writes a chapter around some markup, as a file of an EPUB has it. */
export const chapterOf = (body: string, head = ""): string =>
  `<html xmlns="http://www.w3.org/1999/xhtml"><head>${head}</head><body>${body}</body></html>`;

/** Writes numbered words, so that the first one on a page says how far the reader is. */
export const wordsFrom = (first: number, count: number): string =>
  Array.from({ length: count }, (_, index) => String(first + index)).join(" ");

/** Writes a chapter of numbered words, 50 in a paragraph. */
export const numbered = (count: number): string =>
  chapterOf(
    Array.from({ length: count / 50 }, (_, part) => `<p>${wordsFrom(part * 50, 50)}</p>`).join(""),
  );
