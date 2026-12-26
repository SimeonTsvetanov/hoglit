// The styles of a DOCX: which one is a heading, and what else a paragraph has from its style. The name of a style that Word itself brings is
// English in every language of Word; only its id is translated.
import { attributeOf, type MarkupElement } from "@app/engines/books";
import { isContentsName, lookOfName, type ParagraphLook } from "../paragraphs.ts";
import { childAt, childrenOf, valueAt } from "../look-inside.ts";

/** What a paragraph or a run has from its style. */
export interface DocxStyle extends ParagraphLook {
  readonly isBold: boolean;
  readonly isItalic: boolean;
  /** A line of the list of contents that Word has made. The reader makes its own. */
  readonly isContents: boolean;
  /** The number and the depth of the list to which its paragraphs belong. */
  readonly numbering: MarkupElement | undefined;
}

/** What has no style, or one that is not there. */
const NO_STYLE: DocxStyle = {
  isBold: false,
  isItalic: false,
  isContents: false,
  numbering: undefined,
};
/** A style is based on another one, and a wrong file goes round in a circle. */
const MOST_STEPS = 20;

/** Reads the styles, and returns what finds one by its id. */
export function readDocxStyles(
  file: MarkupElement | undefined,
): (id: string | undefined) => DocxStyle {
  const root = file && childAt(file, "styles");
  const elements = new Map(
    (root === undefined ? [] : childrenOf(root, "style")).map((style) => [
      attributeOf(style, "styleId"),
      style,
    ]),
  );
  const known = new Map<string, DocxStyle>();
  const find = (id: string | undefined, steps: number): DocxStyle => {
    const element = elements.get(id);
    if (id === undefined || element === undefined || steps > MOST_STEPS) return NO_STYLE;
    const found =
      known.get(id) ?? readStyle(element, find(valueAt(element, ["basedOn"]), steps + 1));
    known.set(id, found);
    return found;
  };
  return (id) => find(id, 0);
}

function readStyle(style: MarkupElement, parent: DocxStyle): DocxStyle {
  const name = valueAt(style, ["name"]) ?? "";
  const own = lookOfName(name);
  const paragraph = childAt(style, "pPr");
  return {
    level: own.level ?? readOutline(paragraph) ?? parent.level,
    isSubtitle: own.isSubtitle ?? parent.isSubtitle,
    isQuotation: own.isQuotation ?? parent.isQuotation,
    isContents: isContentsName(name),
    align: paragraph && childAt(paragraph, "jc") ? readAlign(paragraph) : parent.align,
    isBold: readSwitch(style, "b") ?? parent.isBold,
    isItalic: readSwitch(style, "i") ?? parent.isItalic,
    numbering: (paragraph && childAt(paragraph, "numPr")) ?? parent.numbering,
  };
}

/** Reads the level that a paragraph has in the outline. 9 says that it is a text. */
export function readOutline(paragraph: MarkupElement | undefined): number | undefined {
  const written = paragraph && valueAt(paragraph, ["outlineLvl"]);
  const level = Number(written ?? "9");
  return Number.isInteger(level) && level >= 0 && level < 9 ? level + 1 : undefined;
}

/** Reads on which side the lines of a paragraph stand, when it is no usual one. */
export function readAlign(paragraph: MarkupElement): ParagraphLook["align"] {
  const side = valueAt(paragraph, ["jc"]);
  if (side === "center") return "center";
  return side === "right" || side === "end" ? "right" : undefined;
}

/** Reads a setting that is on when it is written, unless it says that it is off. */
export function readSwitch(holder: MarkupElement, name: string): boolean | undefined {
  const element = childAt(holder, "rPr", name);
  if (element === undefined) return undefined;
  return !/^(?:0|false|off|none)$/i.test(attributeOf(element, "val") ?? "");
}
