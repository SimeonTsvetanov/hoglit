// What a chapter says once it is written.
import type { ChapterDocument, Outline, Publication } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { textOf } from "../markup/markup.ts";
import { readHtml } from "../markup/read-markup.ts";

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
