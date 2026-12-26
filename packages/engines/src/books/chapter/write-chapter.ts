// Writes a translated chapter as one HTML document, and measures its text on the way.
import { EMPTY_IN_HTML } from "../markup/read-markup.ts";
import { WORD_BREAKS } from "./html-names.ts";
import { type HtmlElement, type HtmlNode, isBlank, textOfHtml } from "./html-tree.ts";
import { createTextMeter, type TextMeasures } from "./measure-text.ts";
import type { TranslatedChapter } from "./translate-chapter.ts";

/** A chapter as the pages get it. The text of its `body` is the one that was measured, character by character. */
export interface WrittenChapter extends TextMeasures {
  readonly html: string;
}

/**
 * Writes a chapter.
 *
 * @param language - The language of the book, for a chapter that names none.
 */
export function writeChapter(
  { attributes, body }: TranslatedChapter,
  language: string,
): WrittenChapter {
  const parts: string[] = [];
  const meter = createTextMeter();
  const cut = createEdgeCutter(textOfHtml(body));
  // It calls itself, which is safe because `readHtml` makes no tree deeper than a hundred.
  const write = (node: HtmlNode): void => {
    if (typeof node === "string") {
      const text = cut(node);
      parts.push(escapeMarkup(text));
      meter.add(text);
      return;
    }
    if ("mark" in node) {
      meter.begin(node.mark);
      return;
    }
    const { name, content } = node;
    const id = node.attributes.get("id");
    if (id !== undefined) meter.begin(id);
    if (WORD_BREAKS.has(name)) meter.breakWord();
    parts.push(writeTag(node));
    if (EMPTY_IN_HTML.has(name)) return;
    // A browser takes the first line break in it for one of the source, so that one is written twice.
    if (name === "pre" && beginsWithLineBreak(content)) parts.push("\n");
    content.forEach(write);
    parts.push(`</${name}>`);
    if (WORD_BREAKS.has(name)) meter.breakWord();
  };
  write(body);
  const html = { name: "html", attributes: new Map([["lang", language], ...attributes]) };
  const head = "<head><title></title></head>";
  return {
    html: `<!doctype html>${writeTag(html)}${head}${parts.join("")}</html>`,
    ...meter.finish(),
  };
}

function writeTag({ name, attributes }: Pick<HtmlElement, "name" | "attributes">): string {
  const written = [...attributes].map(([key, value]) => ` ${key}="${escapeMarkup(value)}"`);
  return `<${name}${written.join("")}>`;
}

/** Writes a text so that no character in it can begin a tag, end a value, stand for another character or be read as a line break. */
function escapeMarkup(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;")
    .replaceAll("\r", "&#13;");
}

function beginsWithLineBreak(content: readonly HtmlNode[]): boolean {
  const first = content.find(
    (node) => node !== "" && !(typeof node === "object" && "mark" in node),
  );
  return typeof first === "string" && first.startsWith("\n");
}

/**
 * Creates what takes the gaps at the beginning and at the end out of a text that comes piece by piece. No reader sees them, and
 * a KEPUB, which puts boxes around a chapter, would have more of them than the EPUB of the same book.
 */
function createEdgeCutter(text: string): (piece: string) => string {
  let start = 0;
  while (start < text.length && isBlank(text.charAt(start))) start += 1;
  let end = text.length;
  while (end > start && isBlank(text.charAt(end - 1))) end -= 1;
  let place = 0;
  return (piece) => {
    const from = place;
    place += piece.length;
    return piece.slice(Math.max(0, start - from), Math.max(0, end - from));
  };
}
