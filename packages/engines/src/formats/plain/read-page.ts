// Reads a page of HTML: what it says of itself, and its text without the boxes that lie around all of it.
import { attributeOf, elementsIn, type MarkupElement, readHtml, textOf } from "@app/engines/books";
import type { Content, WrittenText } from "./written-text.ts";

/** Says whether a text is a page. A comment or a line of XML can stand before its first tag. */
export function isPage(text: string): boolean {
  return /^\s*(?:<\?xml[^>]{0,300}>\s*)?(?:<!--(?:(?!-->)[^]){0,5000}-->\s*)*<(?:!doctype\s+html|html|head|body|title|meta)\b/i.test(
    text.slice(0, 10_000),
  );
}

/** Reads a page. */
export function readPage(html: string): WrittenText {
  const file = readHtml(html);
  const named = (name: string): readonly string[] =>
    elementsIn(file, "meta")
      .filter((meta) => attributeOf(meta, "name")?.toLowerCase() === name)
      .map((meta) => tidy(attributeOf(meta, "content") ?? ""))
      .filter((content) => content !== "");
  const [page] = elementsIn(file, "html");
  const [title] = elementsIn(file, "title", ["svg", "body"]);
  const headings = elementsIn(file, "h1");
  // A page of one title has the name of the book there.
  const heading = headings.length === 1 && headings[0] ? tidy(textOf(headings[0])) : "";
  return {
    format: "html",
    title:
      named("dc.title")[0] ?? (title && tidy(textOf(title)) !== "" ? tidy(textOf(title)) : heading),
    authors: (named("author").length > 0 ? named("author") : named("dc.creator")).map(turnName),
    language: page && attributeOf(page, "lang"),
    blocks: unwrap(elementsIn(file, "body")[0] ?? file),
    styles: elementsIn(file, "style", ["svg"]).map((style) => textOf(style)),
  };
}

/** A library writes "Carroll, Lewis, 1832-1898". */
const turnName = (name: string): string => name.replace(/^([^,]+), ([^,]+), \d{4}.*$/, "$2 $1");

const tidy = (text: string): string => text.replaceAll(/\s+/g, " ").trim();

const BOXES: ReadonlySet<string> = new Set([
  "",
  "html",
  "body",
  "div",
  "main",
  "article",
  "section",
  "center",
]);

/** Takes the text out of boxes that hold all of it, so that its titles stand side by side. */
function unwrap(element: MarkupElement): Content {
  let { content } = element;
  for (;;) {
    const shown = content.filter((node) =>
      typeof node === "string"
        ? node.trim() !== ""
        : !/^(?:head|script|style|link|meta|title)$/.test(node.name),
    );
    const [only] = shown;
    if (shown.length !== 1 || only === undefined || typeof only === "string") return content;
    if (!BOXES.has(only.name)) return content;
    ({ content } = only);
  }
}
