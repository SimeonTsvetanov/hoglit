// The contents of a text, which are its titles, and the chapter in which each id stands.
import type { ContentsLine } from "../contents/place-contents.ts";
import { attributeOf, makeElement, type MarkupElement, textOf, walk } from "../markup/markup.ts";
import { levelOf } from "./cut-blocks.ts";
import type { Content } from "./written-text.ts";

/** A title in the text, its size and the id with which it is found. */
interface FoundTitle {
  readonly title: string;
  readonly level: number;
  readonly id: string;
}

/** The chapters with an id at each title. */
interface TitledChapters {
  readonly chapters: readonly Content[];
  readonly titles: readonly FoundTitle[];
}

/** Lists all titles, also those deep in a page, and gives an id to each that has none. */
export function listTitles(chapters: readonly Content[]): TitledChapters {
  const titles: FoundTitle[] = [];
  /** It calls itself, and a tree that `readHtml` makes is no deeper than a hundred. */
  const nameIn = (content: Content): Content =>
    content.map((node) => {
      if (typeof node === "string") return node;
      const level = levelOf(node);
      if (level !== undefined) return nameTitle(node, level, titles);
      return { ...node, content: nameIn(node.content) };
    });
  return { chapters: chapters.map(nameIn), titles };
}

function nameTitle(node: MarkupElement, level: number, titles: FoundTitle[]): MarkupElement {
  const title = textOf(withSpaces(node)).replaceAll(/\s+/g, " ").trim();
  if (title === "") return node;
  const own = attributeOf(node, "id");
  const id = own ?? `hoglit-title-${String(titles.length + 1)}`;
  titles.push({ title, level, id });
  return own === undefined ? { ...node, attributes: `${node.attributes} id="${id}"` } : node;
}

/** The lines of a title are words of their own in the contents. */
function withSpaces(title: MarkupElement): MarkupElement {
  const content = title.content.map((node) =>
    typeof node !== "string" && node.name === "br" ? " " : node,
  );
  return { ...title, content };
}

/** Makes the contents of the titles: a smaller one lies under the larger one before it. An address is an id. */
export function listContents(titles: readonly FoundTitle[]): readonly ContentsLine<string>[] {
  const [first, ...others] = titles;
  // The name of the book stands on the shelf, and above all chapters it would only push them to the side.
  const isBookTitle =
    first !== undefined && others.length > 0 && others.every(({ level }) => level > first.level);
  const above: number[] = [];
  return (isBookTitle ? others : titles).map(({ title, level, id }) => {
    while ((above.at(-1) ?? 0) >= level) above.pop();
    above.push(level);
    return { title, depth: above.length - 1, address: id };
  });
}

/** Returns the chapter of each id. Of two elements with the same one the first counts. */
export function mapIds(chapters: readonly Content[]): ReadonlyMap<string, number> {
  const ids = new Map<string, number>();
  for (const [chapter, content] of chapters.entries()) {
    for (const node of walk(makeElement("", {}, content))) {
      if (typeof node === "string") continue;
      // Old pages mark a place with `<a name="…">`.
      const id =
        attributeOf(node, "id") ?? (node.name === "a" ? attributeOf(node, "name") : undefined);
      if (id !== undefined && !ids.has(id)) ids.set(id, chapter);
    }
  }
  return ids;
}
