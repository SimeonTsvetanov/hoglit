// Reads the XML files of a book into a small tree. It is ours, and not the browser's `DOMParser`, for three reasons: a
// worker and a test in Node have none; that one refuses a whole file for one wrong sign, and real books are full of them;
// and it follows what a document type declares, so that a few lines can grow to gigabytes. This one leaves such things out.
//
// Nothing here calls itself, and no text is looked through twice, because a hostile file may be nested a million deep.

import { decodeEntities, type MarkupElement } from "./markup.ts";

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
/** The signs inside a tag that end it, or begin a value in which a ">" is only a sign. */
const END_OR_QUOTE = /[>"']/g;

/**
 * Reads a text as markup. Every text gives a tree, also one that is wrong or no markup at all: an end without a beginning
 * is left out, and what is still open at the end is closed there. After a million tags it stops.
 *
 * @returns An element without a name that holds everything.
 */
export function readMarkup(text: string): MarkupElement {
  const root: OpenElement = { name: "", attributes: "", content: [] };
  const open: [OpenElement, ...OpenElement[]] = [root];
  const top = (): OpenElement => open.at(-1) ?? root;
  let place = 0;
  for (let count = 0; place < text.length && count < MOST_PARTS; count += 1) {
    const start = text.indexOf("<", place);
    if (start !== place) {
      top().content.push(decodeEntities(text.slice(place, start === -1 ? undefined : start)));
    }
    if (start === -1) break;
    const part = readPart(text, start);
    place = part.end;
    if (part.kind === "text") top().content.push(part.text);
    if (part.kind === "end") closeElement(open, part.name);
    if (part.kind === "start") {
      const element: OpenElement = { name: part.name, attributes: part.attributes, content: [] };
      top().content.push(element);
      if (!part.isEmpty && open.length < MOST_DEPTH) open.push(element);
    }
  }
  return root;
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

function readPart(text: string, start: number): Part {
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
  if (written === undefined) return { kind: "text", text: "<", end: start + 1 }; // because it is a sign in a text: "a < b"
  const from = TAG_NAME.lastIndex;
  const to = findTagEnd(text, from);
  const name = written.slice(written.indexOf(":") + 1);
  if (isEnd) return { kind: "end", name, end: to + 1 };
  const attributes = text.slice(from, to);
  return { kind: "start", name, attributes, isEmpty: attributes.endsWith("/"), end: to + 1 };
}

/** Returns where the ">" of a tag stands, or the end of the text when it has none. */
function findTagEnd(text: string, from: number): number {
  let place = from;
  while (place !== -1) {
    END_OR_QUOTE.lastIndex = place;
    const sign = END_OR_QUOTE.exec(text);
    if (sign === null) break;
    if (sign[0] === ">") return sign.index;
    const closing = text.indexOf(sign[0], sign.index + 1);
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
