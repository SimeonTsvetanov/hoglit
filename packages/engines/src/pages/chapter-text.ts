// The bare text of any chapter, for whoever searches in it or reads it aloud. It is the text that stands on the pages, letter by
// letter, so a place found in it is a place on them.
import type { ChapterText, Publication, Result } from "@app/core/contracts";
import { cleanChapter } from "./cleaning/clean-chapter.ts";
import { blockAround, isInsideALine } from "./paragraphs.ts";
import { findLanguage } from "./prepare-chapter.ts";

/** Reads the text of a chapter. It takes no style and no picture along. */
export async function readChapterText(
  { loadChapter, language }: Pick<Publication, "loadChapter" | "language">,
  chapter: number,
): Promise<Result<ChapterText>> {
  const loaded = await loadChapter(chapter);
  if (!loaded.ok) return loaded;
  const clean = cleanChapter({ html: loaded.value.html, styles: [] });
  const text = clean.body.textContent;
  const value = { text, lines: listLines(clean.body), language: findLanguage(clean, language) };
  return { ok: true, value };
}

/** Returns the offsets at which a new line begins. The first is 0 when there is a text at all. */
function listLines(body: Element): readonly number[] {
  const nodes = body.ownerDocument.createTreeWalker(
    body,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
  );
  const lines: number[] = [];
  let block: Element | undefined;
  let isNew = true;
  let offset = 0;
  for (let node = nodes.nextNode(); node !== null; node = nodes.nextNode()) {
    if (node instanceof Element) {
      if (node.localName === "br" || !isInsideALine(node)) isNew = true;
      continue;
    }
    const around = blockAround(node, body);
    const { length } = node.textContent ?? "";
    if (length > 0 && (isNew || around !== block)) lines.push(offset);
    if (length > 0) isNew = false;
    block = around;
    offset += length;
  }
  return lines;
}
