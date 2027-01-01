// The styles of a DOC. Each has a number, is based on another one, and holds settings. Those that Word brings have a second number, which is
// the same in every language, while their names are translated.
import type { Bytes } from "@app/core/contracts";
import { u16 } from "@app/engines/books";
import { lookOfName, type ParagraphLook } from "../paragraphs.ts";
import {
  applyToLetters,
  applyToParagraph,
  type DocParagraph,
  type LetterLook,
  PLAIN_LETTERS,
  PLAIN_PARAGRAPH,
} from "./doc-looks.ts";
import type { Region } from "./doc-map.ts";
import { text16 } from "./numbers.ts";

/** What a paragraph, or letters in it, have from their style. */
export interface DocStyle {
  readonly paragraph: DocParagraph;
  readonly letters: LetterLook;
  /** Only the settings of its letters, for a style that is put over another one. */
  readonly settings: Bytes;
}

const NO_STYLE: DocStyle = {
  paragraph: PLAIN_PARAGRAPH,
  letters: PLAIN_LETTERS,
  settings: new Uint8Array(),
};
/** A style is based on another one, and a wrong file goes round in a circle. */
const MOST_STEPS = 20;
/** This number of a style says that it is based on none. */
const NO_PARENT = 0xfff;
const FOR_PARAGRAPHS = 1;

/** Reads the styles, and returns what finds one by its number. */
export function readDocStyles(tables: Bytes, { from, length }: Region): (id: number) => DocStyle {
  const sheet = tables.subarray(from, from + length);
  const head = 2 + u16(sheet, 0);
  const [count, size] = [u16(sheet, 2), u16(sheet, 4)];
  const places: { readonly at: number; readonly end: number }[] = [];
  for (let at = head; places.length < count && at < sheet.length;) {
    const end = at + 2 + u16(sheet, at);
    places.push({ at: at + 2, end });
    at = end;
  }
  const known = new Map<number, DocStyle>();
  const find = (id: number, steps: number): DocStyle => {
    const place = places[id];
    if (place === undefined || place.end - place.at < size || steps > MOST_STEPS) return NO_STYLE;
    const parent = u16(sheet, place.at + 2) >> 4;
    const found =
      known.get(id) ??
      readStyle(
        sheet.subarray(place.at, place.end),
        size,
        parent === NO_PARENT ? NO_STYLE : find(parent, steps + 1),
      );
    known.set(id, found);
    return found;
  };
  return (id) => find(id, 0);
}

function readStyle(style: Bytes, size: number, parent: DocStyle): DocStyle {
  const nameLength = u16(style, size);
  const name = text16(style, size + 2, nameLength);
  const parts = readParts(style, size + 2 + (nameLength + 1) * 2);
  const isForParagraphs = (u16(style, 2) & 0xf) === FOR_PARAGRAPHS;
  const own = { ...lookOfNumber(u16(style, 0) & 0xfff), ...lookOfName(name) };
  const [first, second] = parts;
  const settings = (isForParagraphs ? second : first) ?? NO_STYLE.settings;
  // The settings of a paragraph begin with the number of the style itself.
  const ofParagraph = isForParagraphs && first !== undefined ? first.subarray(2) : undefined;
  const paragraph = { ...parent.paragraph, isContents: false, ...own };
  return {
    paragraph: ofParagraph === undefined ? paragraph : applyToParagraph(paragraph, ofParagraph),
    letters: applyToLetters(parent.letters, settings),
    settings,
  };
}

/** The parts of a style with its settings. Each has its length in front, and begins at an even place. */
function readParts(style: Bytes, from: number): readonly Bytes[] {
  const parts: Bytes[] = [];
  for (let at = from; at + 2 <= style.length && parts.length < 2;) {
    const length = u16(style, at);
    parts.push(style.subarray(at + 2, at + 2 + length));
    at += 2 + length + (length % 2);
  }
  return parts;
}

const TITLE = 62;
const SUBTITLE = 74;
const QUOTATIONS: ReadonlySet<number> = new Set([84, 180, 181]);

/** Says what a style means that Word brings: 1 to 9 are the headings, and 19 to 27 the lines of its list of contents. */
function lookOfNumber(number: number): ParagraphLook & { readonly isContents?: boolean } {
  if (number >= 1 && number <= 9) return { level: number };
  if (number >= 19 && number <= 27) return { isContents: true };
  if (number === TITLE) return { level: 0 };
  if (number === SUBTITLE) return { isSubtitle: true };
  return QUOTATIONS.has(number) ? { isQuotation: true } : {};
}
