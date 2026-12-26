// The lists of an ODT. They stand in one another as in HTML, but a program cuts one list into several when a deeper one between its lines
// has another style, and says that the second goes on where the first has stopped. So they are read line by line, and nested again.
import { attributeOf, type Content, type MarkupElement } from "@app/engines/books";
import { childrenOf } from "../look-inside.ts";
import { type ListLine, nestLists } from "../nest-lists.ts";
import type { OdtStyles } from "./odt-styles.ts";

/** Where a list stands: which style it has, and how deep it is. */
interface ListPlace {
  readonly style: string | undefined;
  readonly depth: number;
}

/** Writes lists that follow one another. */
export type ListWriter = (
  lists: readonly MarkupElement[],
  writeBlocks: (holder: MarkupElement) => Content,
) => Content;

/** Makes what writes the lists of one document, in the order of its text. */
export function createListWriter(styles: OdtStyles): ListWriter {
  /** The last number of each style at each depth. */
  const counts = new Map<string, number>();

  const readList = (
    list: MarkupElement,
    outer: ListPlace | undefined,
    writeBlocks: (holder: MarkupElement) => Content,
  ): readonly ListLine[] => {
    const depth = outer === undefined ? 0 : outer.depth + 1;
    const place = { style: attributeOf(list, "style-name") ?? outer?.style, depth };
    const { type, start } = styles.listAt(place.style, depth);
    const key = `${String(depth)} ${place.style ?? ""}`;
    if (!goesOn(list)) counts.delete(key);
    return childrenOf(list).flatMap((item) => {
      const { own, deeper } = splitItem(item);
      const under = deeper.flatMap((one) => readList(one, place, writeBlocks));
      if (own.content.length === 0) return under; // it is there only to stand around the deeper list
      const number = Number(attributeOf(item, "start-value") ?? (counts.get(key) ?? start - 1) + 1);
      counts.set(key, number);
      return [{ depth, type, number, content: unwrapOnly(writeBlocks(own)) }, ...under];
    });
  };

  return (lists, writeBlocks) => {
    const lines = lists.flatMap((list) => readList(list, undefined, writeBlocks));
    // A heading with a number stands in a list in old files. It has to stay one of the chapters.
    return lines.some(({ content }) => content.some(isHeading))
      ? lines.flatMap(({ content }) => content)
      : nestLists(lines);
  };
}

const goesOn = (list: MarkupElement): boolean =>
  attributeOf(list, "continue-numbering") === "true" ||
  attributeOf(list, "continue-list") !== undefined;

/** Takes the deeper lists out of the end of a line. One with a text behind it stays where it is. */
function splitItem(item: MarkupElement): {
  readonly own: MarkupElement;
  readonly deeper: readonly MarkupElement[];
} {
  const parts = childrenOf(item);
  const last = parts.findLastIndex(({ name }) => name !== "list");
  return { own: { ...item, content: parts.slice(0, last + 1) }, deeper: parts.slice(last + 1) };
}

const isHeading = (block: Content[number]): boolean =>
  typeof block !== "string" && /^h\d$/.test(block.name);

/** The one paragraph of a line is the line itself. */
function unwrapOnly(content: Content): Content {
  const [first, ...others] = content;
  const isPlain = typeof first === "object" && first.name === "p" && first.attributes === "";
  return isPlain && others.length === 0 ? first.content : content;
}
