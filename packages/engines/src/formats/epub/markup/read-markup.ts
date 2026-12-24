// Reads the files of a book, its lists in XML and its chapters in HTML, into a small tree. It is ours, and not the browser's
// `DOMParser`, for three reasons: a worker and a test in Node have none; that one refuses a whole XML file for one wrong
// character, and real books are full of them; and it follows what a document type declares, so that a few lines can grow to
// gigabytes. This one leaves such things out.
//
// Nothing here calls itself, and no text is looked through twice, because a hostile file may be nested a million deep.

import { decodeEntities } from "./entities.ts";
import type { MarkupElement } from "./markup.ts";

/** An element whose end has not been seen yet. */
interface OpenElement extends MarkupElement {
  readonly content: (MarkupElement | string)[];
}

/**
 * An element deeper than this stands beside its parent and not in it, so no text is lost. No honest book comes near; in a
 * hostile one, whoever asks each element for its text would else read the same text a hundred thousand times.
 */
const MOST_DEPTH = 100;
/** Tags, comments and the like. The largest list of files that we allow has 20,000; a million take about 100 MB of memory. */
const MOST_PARTS = 1_000_000;

/** What is no element, by its beginning, with its end. The longer beginnings stand first. */
const ASIDES = [
  { start: "<!--", end: "-->" },
  { start: "<![CDATA[", end: "]]>" },
  { start: "<?", end: "?>" },
] as const;

const TAG_NAME = /[\p{L}_][^\s/>]*/uy;
/** The characters inside a tag that end it, or begin a value in which a ">" is only a character. */
const END_OR_QUOTE = /[>"']/g;

/** Elements that hold nothing in HTML and need no end, so what follows one of them stands beside it. */
export const EMPTY_IN_HTML: ReadonlySet<string> = new Set(
  "area base br col embed hr img input link meta param source track wbr".split(" "),
);
/** Elements whose text is a program or a style: a "<" in it begins no tag. */
const RAW_IN_HTML: ReadonlySet<string> = new Set(["script", "style"]);

/** The line of a list, and what it is a line of. The last two are lists of old HTML. */
const LINES_AND_LISTS: ReadonlySet<string> = new Set(["li", "ol", "ul", "menu", "dir"]);

/** What may stand in the head of a page, by the standard of HTML. Anything else begins the body, also without a `<body>`. */
const IN_HEAD: ReadonlySet<string> = new Set(
  "base basefont bgsound link meta noframes noscript script style template title".split(" "),
);

/**
 * Reads a text as XML. Every text gives a tree, also one that is wrong or no markup at all: an end without a beginning
 * is left out, and what is still open at the end is closed there. After a million tags it stops.
 *
 * @returns An element without a name that holds everything.
 */
export function readMarkup(text: string): MarkupElement {
  return readTree(text, { isHtml: false });
}

/**
 * Reads a chapter, or the contents, as {@link readMarkup} does, and bears old HTML too, which many books hold although an
 * EPUB may not: names in capitals, a `<br>` or a `<li>` that nobody closes, a program with a "<" in it.
 *
 * @returns An element without a name that holds everything. All names in it are in small letters.
 */
export function readHtml(text: string): MarkupElement {
  return readTree(text, { isHtml: true });
}

function readTree(text: string, { isHtml }: { readonly isHtml: boolean }): MarkupElement {
  const root: OpenElement = { name: "", attributes: "", content: [] };
  const open: [OpenElement, ...OpenElement[]] = [root];
  const top = (): OpenElement => open.at(-1) ?? root;
  const readRaw = createRawReader(text);
  let place = 0;
  for (let count = 0; place < text.length && count < MOST_PARTS; count += 1) {
    const start = text.indexOf("<", place);
    if (start !== place) {
      top().content.push(decodeEntities(text.slice(place, start === -1 ? undefined : start)));
    }
    if (start === -1) break;
    const part = readPart(text, start, isHtml);
    place = part.end;
    if (part.kind === "text") top().content.push(part.text);
    if (part.kind === "end") closeElement(open, part.name);
    if (part.kind !== "start") continue;
    const { name, attributes, isEmpty } = part;
    if (isHtml) closeForgotten(open, name);
    const element: OpenElement = { name, attributes, content: [] };
    top().content.push(element);
    if (isEmpty) continue;
    if (isHtml && RAW_IN_HTML.has(name)) place = readRaw(element, place);
    else if (open.length < MOST_DEPTH) open.push(element);
  }
  return root;
}

/**
 * Creates what puts the text of a style or a program into its element, and returns where the text goes on. One without an
 * end gets nothing, and the text behind it is read as usual.
 */
function createRawReader(text: string): (element: OpenElement, from: number) => number {
  /** Where the search has found no end once, there is none for the next one either, and nobody looks a second time. */
  const withoutEnd = new Set<string>();
  return ({ name, content }, from) => {
    if (withoutEnd.has(name)) return from;
    const end = new RegExp(`</${name}`, "gi");
    end.lastIndex = from;
    const to = end.exec(text)?.index;
    if (to === undefined) {
      withoutEnd.add(name);
      return from;
    }
    // Real books hide it from old programs in a CDATA part, whose characters would be mistakes in a style.
    content.push(decodeEntities(text.slice(from, to).replaceAll(/<!\[CDATA\[|\]\]>/g, "")));
    return to;
  };
}

/** Ends what a page of HTML may leave open, when an element begins that cannot stand in it. */
function closeForgotten(open: OpenElement[], next: string): void {
  // Else a chapter that forgot to close its head would be one without a text.
  if (next === "body" || (open.at(-1)?.name === "head" && !IN_HEAD.has(next))) {
    closeElement(open, "head");
  }
  if (next !== "li") return;
  // And else the second line of a list would stand in the first one. A line of a list inside that line ends nothing.
  const around = open.findLast(({ name }) => LINES_AND_LISTS.has(name));
  if (around?.name === "li") closeElement(open, "li");
}

/** Ends the innermost open element of this name, and with it all that nobody has ended inside it. */
function closeElement(open: OpenElement[], name: string): void {
  const last = open.findLastIndex((element) => element.name === name);
  if (last > 0) open.length = last;
}

/** What begins with a "<", and where the text goes on behind it. */
type Part = { readonly end: number } & (
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "end"; readonly name: string }
  | {
      readonly kind: "start";
      readonly name: string;
      readonly attributes: string;
      readonly isEmpty: boolean;
    }
  | { readonly kind: "nothing" }
);

function readPart(text: string, start: number, isHtml: boolean): Part {
  const aside = ASIDES.find((one) => text.startsWith(one.start, start));
  if (aside !== undefined) {
    const from = start + aside.start.length;
    const found = text.indexOf(aside.end, from);
    const to = found === -1 ? text.length : found;
    const end = to + aside.end.length;
    return aside.start === "<![CDATA["
      ? { kind: "text", text: text.slice(from, to), end }
      : { kind: "nothing", end };
  }
  if (text.startsWith("<!", start)) {
    return { kind: "nothing", end: findDeclarationEnd(text, start) };
  }
  const isEnd = text.startsWith("/", start + 1);
  TAG_NAME.lastIndex = start + (isEnd ? 2 : 1);
  const written = TAG_NAME.exec(text)?.[0];
  if (written === undefined) return { kind: "text", text: "<", end: start + 1 }; // because it is a character in a text: "a < b"
  const from = TAG_NAME.lastIndex;
  const to = findTagEnd(text, from);
  const local = written.slice(written.indexOf(":") + 1);
  const name = isHtml ? local.toLowerCase() : local;
  if (isEnd) return { kind: "end", name, end: to + 1 };
  const attributes = text.slice(from, to);
  const isEmpty = attributes.endsWith("/") || (isHtml && EMPTY_IN_HTML.has(name));
  return { kind: "start", name, attributes, isEmpty, end: to + 1 };
}

/** Returns where the ">" of a tag stands, or the end of the text when it has none. */
function findTagEnd(text: string, from: number): number {
  let place = from;
  while (place !== -1) {
    END_OR_QUOTE.lastIndex = place;
    const character = END_OR_QUOTE.exec(text);
    if (character === null) break;
    if (character[0] === ">") return character.index;
    const closing = text.indexOf(character[0], character.index + 1);
    if (closing === -1) break;
    place = closing + 1;
  }
  return text.length;
}

/** Returns where a `<!DOCTYPE …>` ends. The list in its brackets, where a bomb of entities would stand, is left out unread. */
function findDeclarationEnd(text: string, start: number): number {
  const end = text.indexOf(">", start);
  if (end === -1) return text.length;
  const list = text.slice(start, end).indexOf("[");
  if (list === -1) return end + 1;
  const listEnd = text.indexOf("]", start + list);
  const last = listEnd === -1 ? -1 : text.indexOf(">", listEnd);
  return last === -1 ? text.length : last + 1;
}
