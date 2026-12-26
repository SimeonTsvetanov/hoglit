// Turns the elements of an FB2 into those of HTML. Its own names stay as classes, and `fb2-styles.ts` says how each looks.
import { attributeOf, elementsIn, makeElement, type MarkupElement } from "@app/engines/books";
import type { Chapter } from "./cut-chapters.ts";

type Content = MarkupElement["content"];

/** Elements that become one of HTML, with their own name as its class where HTML has none for them. */
const WRITTEN_AS: ReadonlyMap<string, string> = new Map([
  ...["p", "strong", "sub", "sup", "code", "table", "tr", "th", "td"].map(
    (name) => [name, name] as const,
  ),
  ["emphasis", "em"],
  ["strikethrough", "s"],
  ["style", "span"],
  ...["v", "subtitle", "text-author", "date"].map((name) => [name, "p"] as const),
  ...["poem", "stanza", "annotation"].map((name) => [name, "div"] as const),
  ...["epigraph", "cite"].map((name) => [name, "blockquote"] as const),
]);
const CLASSES: ReadonlySet<string> = new Set(
  "v subtitle text-author date poem stanza annotation epigraph cite".split(" "),
);
/** Elements that hold a line of text. A picture in one stands between its words. */
const LINES: ReadonlySet<string> = new Set("p v subtitle text-author date th td".split(" "));

/** Returns the id that a section gets when the file gives it none, so that the contents can lead there. */
export function nameSection(number: number): string {
  return `hoglit-section-${String(number)}`;
}

/** Translates a chapter, as `readMarkup` gives it. */
export function translateFb2(
  { content }: MarkupElement,
  { firstSection, depth, isNotes }: Omit<Chapter, "from" | "to">,
): MarkupElement {
  let number = firstSection;
  /** Translates what is in an element. It calls itself, and `readMarkup` makes no tree deeper than a hundred. */
  const translate = (inside: Content, level: number, isLine: boolean): Content =>
    inside.map((node) => (typeof node === "string" ? node : write(node, level, isLine)));
  const write = (element: MarkupElement, level: number, isLine: boolean): MarkupElement => {
    const { name } = element;
    const id = attributeOf(element, "id");
    if (name === "body") return makeElement("div", {}, translate(element.content, level, false));
    if (name === "section") {
      const own = id ?? nameSection(number);
      number += 1;
      const isNote = isNotes ? "note-text" : undefined;
      const inside = translate(element.content, level + 1, false);
      return makeElement("section", { id: own, class: isNote }, inside);
    }
    if (name === "title") return writeTitle(element, level, isNotes && level > 0);
    if (name === "image") return writePicture(element, isLine);
    if (name === "empty-line") return makeElement("div", { class: "empty-line" });
    if (name === "a") return writeLink(element, translate(element.content, level, true));
    const written = WRITTEN_AS.get(name) ?? (isLine ? "span" : "div");
    const attributes = {
      id,
      class: CLASSES.has(name) ? name : undefined,
      lang: attributeOf(element, "lang"),
      colspan: attributeOf(element, "colspan"),
      rowspan: attributeOf(element, "rowspan"),
      align: attributeOf(element, "align"),
    };
    const inside = translate(element.content, level, isLine || LINES.has(name));
    return makeElement(written, attributes, inside);
  };
  const writeTitle = (title: MarkupElement, level: number, isOfNote: boolean): MarkupElement => {
    const written = elementsIn(title, "p");
    const lines = (written.length === 0 ? [title] : written).map(({ content: line }) =>
      translate(line, level, true),
    );
    // A title of several lines is one heading.
    const inside = lines.flatMap((line, index) =>
      index === 0 ? line : [makeElement("br"), ...line],
    );
    const heading = `h${String(Math.min(level + 1, 6))}`;
    return isOfNote
      ? makeElement("p", { class: "note-title" }, inside)
      : makeElement(heading, { class: "title" }, inside);
  };
  return { name: "", attributes: "", content: translate(content, Math.max(0, depth - 1), false) };
}

function writePicture(image: MarkupElement, isLine: boolean): MarkupElement {
  const picture = makeElement("img", {
    id: attributeOf(image, "id"),
    src: attributeOf(image, "href"),
    alt: attributeOf(image, "alt") ?? attributeOf(image, "title") ?? "",
  });
  return isLine ? picture : makeElement("div", { class: "picture" }, [picture]);
}

function writeLink(link: MarkupElement, inside: Content): MarkupElement {
  const isNote = attributeOf(link, "type") === "note";
  const href = attributeOf(link, "href");
  return makeElement("a", { href, class: isNote ? "note" : undefined }, inside);
}
