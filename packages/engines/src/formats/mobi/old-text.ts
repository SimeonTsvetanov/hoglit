// The text of an old book (MOBI 6 and before): HTML of the nineties with words of its own. A link names the byte to which it leads, a
// picture the number of its record, and a paragraph says in "width" how far its first line is set in.
import type { Bytes } from "@app/core/contracts";
import { attributeOf, makeElement, type MarkupElement, readHtml } from "@app/engines/books";
import { cutOldText } from "./cut-old-text.ts";
import { findContentsPage, listHeadings, nameAddress, placeOf } from "./find-old-contents.ts";
import { listContents } from "./list-contents.ts";
import { changeElements, type OpenText } from "./open-text.ts";
import type { Index } from "./read-index.ts";

const LINK = /<[^<>]+\sfilepos=["']?(\d{1,10})/gi;
/** The bytes in which the head of the book stands. */
const HEAD = 10_000;
/** How far back the beginning of a tag is looked for. */
const LONGEST_TAG = 2000;

/** Opens the text of an old book. `index` is the list of its contents, when it has one. */
export function openOldText(text: Bytes, encoding: string, index: Index | undefined): OpenText {
  // One character for each byte, because the links count bytes.
  const characters = new TextDecoder("windows-1252").decode(text);
  const decode = (from: number, to: number): string =>
    new TextDecoder(encoding).decode(text.subarray(from, to));
  const parts = cutOldText(characters);
  const listed =
    index &&
    listContents(index, ({ place }) => (place === undefined ? undefined : nameAddress(place)));
  const headings = listHeadings(characters, decode);
  const goals = [
    ...[...characters.matchAll(LINK)].map(([, place]) => Number(place)),
    ...[...(listed ?? []), ...headings].map(({ address }) => placeOf(address ?? "") ?? 0),
  ].map((place) => findMark(place, characters));
  const marks = [...new Set(goals)].sort((one, other) => one - other);

  const readTree = (chapter: number): MarkupElement => {
    const { from, to } = parts[chapter] ?? { from: 0, to: 0 };
    let page = "";
    let at = from;
    for (const mark of marks.filter((place) => place >= from && place < to)) {
      // The element there gets the id. Where none begins, an empty one is put in.
      const [tag = ""] = /^<[a-z][a-z\d]*(?=[\s>])/i.exec(characters.slice(mark, mark + 20)) ?? [];
      const id = `id="${nameMark(mark)}"`;
      page += `${decode(at, mark + tag.length)}${tag === "" ? `<a ${id}></a>` : ` ${id}`}`;
      at = mark + tag.length;
    }
    return changeElements(readHtml(page + decode(at, to)), translateElement);
  };
  const goalAt: OpenText["goalAt"] = (address) => {
    const place = placeOf(address);
    if (place === undefined) return undefined;
    const mark = findMark(place, characters);
    const chapter = parts.findIndex(({ to }) => mark < to);
    return chapter === -1 ? undefined : { chapter, id: nameMark(mark) };
  };
  const contents = [listed, findContentsPage(decode(0, HEAD), { readTree, goalAt }), headings];
  return {
    chapterCount: parts.length,
    readTree,
    goalAt,
    pictureAt: (address) => {
      const [, number] = /^recindex:(\d{1,6})$/.exec(address) ?? [];
      return number === undefined ? undefined : Number(number) - 1;
    },
    contents: contents.find((lines) => lines !== undefined && lines.length > 1) ?? [],
    stylesOf: () => [OLD_STYLES],
  };
}

const nameMark = (mark: number): string => `filepos${String(mark)}`;

/** Returns where the mark for a place can stand: in front of the tag, when the place is inside one. */
function findMark(place: number, characters: string): number {
  const before = characters.slice(Math.max(place - LONGEST_TAG, 0), place);
  const tag = before.lastIndexOf("<");
  return tag > before.lastIndexOf(">") ? place - before.length + tag : place;
}

/** Writes what only this format says in the words of HTML. */
function translateElement(element: MarkupElement): MarkupElement {
  // The head of the book points to its contents there, and a page shows nothing of it.
  if (element.name === "guide") return makeElement("");
  // Here begins a chapter, so the page has ended already. What a careless program wrote into the mark stays.
  if (element.name === "pagebreak") return makeElement("", {}, element.content);
  const filepos = attributeOf(element, "filepos");
  if (filepos !== undefined) return addAttributes(element, { href: nameAddress(Number(filepos)) });
  const picture = attributeOf(element, "recindex");
  if (picture !== undefined) return addAttributes(element, { src: `recindex:${picture}` });
  if (element.name === "font") return { ...addAttributes(element, sizeOf(element)), name: "span" };
  return SET_IN.has(element.name) ? addAttributes(element, { style: styleOf(element) }) : element;
}

function addAttributes(
  element: MarkupElement,
  added: Readonly<Record<string, string | undefined>>,
): MarkupElement {
  // In front, because of two with one name the first counts.
  const { attributes } = makeElement("", added);
  return { ...element, attributes: ` ${attributes} ${element.attributes}` };
}

/** What the seven sizes of a letter are to the usual one, the third. The Kindle shows them closer together than a browser. */
const SIZES = [0.75, 0.88, 1, 1.13, 1.25, 1.38, 1.5];

function sizeOf(font: MarkupElement): { readonly style?: string } {
  const [, sign, digits] = /^([+-]?)(\d)$/.exec(attributeOf(font, "size")?.trim() ?? "") ?? [];
  if (digits === undefined) return {};
  // With a sign it counts from the usual one.
  const number = sign === "" ? Number(digits) : 3 + Number(`${sign ?? ""}${digits}`);
  const size = SIZES[Math.min(Math.max(number, 1), SIZES.length) - 1] ?? 1;
  return { style: `font-size: ${String(size)}em` };
}

/** The elements in which "width" and "height" are no size: they set the first line in, and leave room above. */
const SET_IN: ReadonlySet<string> = new Set(
  "p div blockquote h1 h2 h3 h4 h5 h6 ul ol li center".split(" "),
);
const LENGTH = /^-?\d+(?:\.\d+)?(?:em|pt|px|%)?$/;

function styleOf(element: MarkupElement): string | undefined {
  const lengthOf = (name: string): string | undefined => {
    const length = attributeOf(element, name)?.trim() ?? "";
    if (!LENGTH.test(length)) return undefined;
    return /\d$/.test(length) ? `${length}px` : length;
  };
  const indent = lengthOf("width");
  const above = lengthOf("height");
  const styles = [
    ...(above === undefined || above.startsWith("-") ? [] : [`margin-top: ${above}`]),
    ...(indent === undefined ? [] : [`text-indent: ${indent}`]),
    // The other lines of such a paragraph are set in, and the first one is not.
    ...(indent?.startsWith("-") === true ? [`padding-left: ${indent.slice(1)}`] : []),
  ];
  return styles.length === 0 ? undefined : styles.join("; ");
}

/** The old programs left no room between paragraphs, and little in front of a quotation. */
const OLD_STYLES = `
p { margin-top: 0; margin-bottom: 0; }
blockquote { margin: 0 0 0 1em; }
`;
