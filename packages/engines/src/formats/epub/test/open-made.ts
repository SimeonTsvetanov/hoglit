// Opens small made-up books, for the tests of chapters and contents.
import type { ChapterDocument, Outline, Publication } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { textOf } from "../markup/markup.ts";
import { readHtml } from "../markup/read-markup.ts";
import { epubOpener } from "../opener.ts";
import { type EpubParts, fileOf, makeEpub } from "./epub-files.ts";

/** Opens a book that `makeEpub` packs. */
export async function openMade(parts: EpubParts): Promise<Publication> {
  return valueOf(await epubOpener.open(fileOf(makeEpub(parts))), "the made-up book");
}

/** Opens a book with these chapters, each the text of a whole file, and more lines and files when they are given. */
export function openChapters(
  chapters: Readonly<Record<string, string>>,
  { items = "", files = {} }: Pick<EpubParts, "items" | "files"> = {},
): Promise<Publication> {
  const names = Object.keys(chapters);
  const lines = names.map(
    (name) => `<item id="${name}" href="${name}" media-type="application/xhtml+xml"/>`,
  );
  const spine = names.map((name) => `<itemref idref="${name}"/>`).join("");
  const texts = Object.entries(chapters).map(([name, text]) => [`OEBPS/${name}`, text] as const);
  const list = `<manifest>${lines.join("")}${items}</manifest><spine>${spine}</spine>`;
  return openMade({ files: { "OEBPS/book.opf": list, ...Object.fromEntries(texts), ...files } });
}

/** Returns a chapter of a book, or fails the test. */
export async function chapterOf(book: Publication, chapter = 0): Promise<ChapterDocument> {
  return valueOf(await book.loadChapter(chapter), `chapter ${String(chapter)}`);
}

/** Returns the outline of a book, or fails the test. */
export async function outlineOf(book: Publication): Promise<Outline> {
  return valueOf(await book.countOutline(), "the outline");
}

/** Returns what stands in the `body` of a chapter, as it is written. */
export function bodyOf({ html }: Pick<ChapterDocument, "html">): string {
  return html.slice(html.indexOf(">", html.indexOf("<body")) + 1, html.lastIndexOf("</body>"));
}

/** Returns the text in a written body, as a browser reads it: the first line break of a `<pre>` belongs to the source. */
export function textOfBody(body: string): string {
  return textOf(readHtml(body.replaceAll(/(<pre[^>]*>)\n/g, "$1")));
}
