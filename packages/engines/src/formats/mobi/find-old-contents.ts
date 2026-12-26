// The contents of an old book that has no list of them: the page to which the book points for them, or its headings.
import {
  attributeOf,
  type ContentsLine,
  elementsIn,
  type MarkupElement,
  readHtml,
  textOf,
} from "@app/engines/books";
import type { OpenText } from "./open-text.ts";

type Lines = readonly ContentsLine<string>[];

/** Returns the address of a byte of the text. */
export const nameAddress = (place: number): string => `filepos:${String(place)}`;

/** Returns the byte at an address, or `undefined` for one that leads out of the book. */
export function placeOf(address: string): number | undefined {
  const [, place] = /^filepos:(\d{1,10})$/.exec(address) ?? [];
  return place === undefined ? undefined : Number(place);
}

/**
 * Lists the links on the page with the contents.
 *
 * @param head - The beginning of the text, which names the page.
 */
export function findContentsPage(
  head: string,
  { readTree, goalAt }: Pick<OpenText, "readTree" | "goalAt">,
): Lines {
  const page = elementsIn(readHtml(head), "reference").find(
    (reference) => attributeOf(reference, "type")?.toLowerCase() === "toc",
  );
  const place = page === undefined ? undefined : attributeOf(page, "filepos");
  const goal = place === undefined ? undefined : goalAt(nameAddress(Number(place)));
  return goal === undefined ? [] : raise(listLinks(readTree(goal.chapter), 0));
}

/** One in a quotation or in a list is a line under the others. */
function listLinks(element: MarkupElement, depth: number): Lines {
  // It calls itself, which is safe because `readHtml` makes no tree deeper than a hundred.
  return element.content.flatMap((node) => {
    if (typeof node === "string") return [];
    const address = attributeOf(node, "href") ?? "";
    if (node.name !== "a" || placeOf(address) === undefined) {
      return listLinks(node, depth + (/^(?:blockquote|ul|ol)$/.test(node.name) ? 1 : 0));
    }
    const title = cleanTitle(textOf(node));
    return title === "" ? [] : [{ title, depth, address }];
  });
}

/** The characters in which a heading ends. */
const LONGEST_HEADING = 1000;

/**
 * Lists the headings of the whole text.
 *
 * @param characters - The text with one character for each byte.
 * @param decode - Returns the text from one byte to another.
 */
export function listHeadings(
  characters: string,
  decode: (from: number, to: number) => string,
): Lines {
  const lines = [...characters.matchAll(/<h([1-3])\b/gi)].flatMap(({ index, 1: level = "" }) => {
    const end = characters.slice(index, index + LONGEST_HEADING).search(/<\/h/i);
    if (end === -1) return [];
    const title = cleanTitle(textOf(readHtml(decode(index, index + end))));
    return title === "" ? [] : [{ title, depth: Number(level), address: nameAddress(index) }];
  });
  return raise(lines);
}

/** Lets the depths begin at 0. */
function raise(lines: Lines): Lines {
  const least = lines.reduce((depth, line) => Math.min(depth, line.depth), Infinity);
  return lines.map((line) => ({ ...line, depth: line.depth - least }));
}

const cleanTitle = (text: string): string => text.replaceAll(/\s+/g, " ").trim();
