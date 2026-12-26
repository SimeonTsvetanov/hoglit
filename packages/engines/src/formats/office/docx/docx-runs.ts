// The inside of a paragraph of a DOCX: letters with their look, links, pictures and the marks of notes.
import {
  attributeOf,
  elementsIn,
  makeElement,
  type MarkupElement,
  textOf,
} from "@app/engines/books";
import { valueAt } from "../look-inside.ts";
import { markPlace } from "../paragraphs.ts";
import type { Mark, Piece } from "../pieces.ts";
import type { NoteMarks } from "../note-marks.ts";
import { type DocxStyle, readSwitch } from "./docx-styles.ts";
import { goalOfField } from "../field-link.ts";
import { unwrap } from "./unwrap.ts";

/** What the runs of a document need to know of it. */
export interface RunSource {
  readonly styleOf: (id: string | undefined) => DocxStyle;
  /** The path of the picture with this id. */
  readonly pictureOf: (id: string) => string | undefined;
  readonly notes: NoteMarks;
}

/** What was found in a paragraph. */
export interface FoundRuns {
  readonly pieces: readonly Piece[];
  /** The boxes with a text of their own that hang at it. */
  readonly boxes: readonly MarkupElement[];
}

/** Reads one paragraph after the other, because a field can begin in one and end in the next. */
export type ReadRuns = (paragraph: MarkupElement, style: DocxStyle) => FoundRuns;

/** A field is a small program: its text, and what came out of it. */
interface Field {
  program: string;
  isResult: boolean;
}

/** Makes the reader of the runs of one file. */
export function createRunReader(source: RunSource): ReadRuns {
  const fields: Field[] = [];
  return (paragraph, style) => {
    const pieces: Piece[] = [];
    const boxes: MarkupElement[] = [];
    /** It calls itself for a link, which has runs in it. */
    const readAll = (element: MarkupElement, goal: string | undefined): void => {
      for (const child of unwrap(element)) {
        if (child.name === "r") {
          const link =
            goal ?? goalOfField(fields.findLast(({ isResult }) => isResult)?.program ?? "");
          readRun(child, { source, style, goal: link, fields, pieces, boxes });
        } else if (child.name === "hyperlink") readAll(child, attributeOf(child, "anchor") ?? goal);
        else if (child.name === "fldSimple") readAll(child, goal);
        else if (child.name === "bookmarkStart") pieces.push(place(child));
        else if (child.name.startsWith("oMath")) {
          pieces.push({ node: textOf(child), marks: new Set(), goal });
        }
      }
    };
    readAll(paragraph, undefined);
    return { pieces, boxes };
  };
}

/** The place to which a link leads. */
export function place(bookmark: MarkupElement): Piece {
  return { node: markPlace(attributeOf(bookmark, "name") ?? ""), marks: new Set() };
}

interface RunWork {
  readonly source: RunSource;
  readonly style: DocxStyle;
  readonly goal: string | undefined;
  readonly fields: Field[];
  readonly pieces: Piece[];
  readonly boxes: MarkupElement[];
}

function readRun(run: MarkupElement, work: RunWork): void {
  const { source, style, goal, fields, pieces, boxes } = work;
  if (readSwitch(run, "vanish")) return;
  const marks = marksOf(run, style, source.styleOf(valueAt(run, ["rPr", "rStyle"])));
  const add = (node: Piece["node"]): void => {
    if (fields.every(({ isResult }) => isResult)) pieces.push({ node, marks, goal });
  };
  for (const part of unwrap(run)) {
    const text = LETTERS.get(part.name);
    if (text !== undefined) add(text);
    else if (part.name === "t") add(textOf(part));
    else if (part.name === "r") {
      readRun(part, work);
    } // the signs under small letters
    else if (part.name === "br") {
      add(BREAKS.has(attributeOf(part, "type") ?? "") ? " " : makeElement("br"));
    } else if (part.name === "cr") add(makeElement("br"));
    else if (part.name === "sym") add(symbolOf(part));
    else if (part.name === "fldChar") turnField(attributeOf(part, "fldCharType"), fields);
    else if (part.name === "instrText") addProgram(textOf(part), fields);
    else if (NOTES.has(part.name)) {
      const node = source.notes.ask(`${part.name} ${attributeOf(part, "id") ?? ""}`);
      if (node !== undefined) pieces.push({ node, marks: new Set() });
    } else if (PICTURES.has(part.name)) {
      for (const picture of picturesIn(part, source.pictureOf)) add(picture);
      boxes.push(...elementsIn(part, "txbxContent", ["txbxContent", "Fallback"]));
    }
  }
}

const LETTERS: ReadonlyMap<string, string> = new Map([
  ["tab", "\u2003"],
  ["ptab", "\u2003"],
  ["noBreakHyphen", "\u2011"],
  ["softHyphen", "\u00ad"],
]);
/** Breaks that end a page or a column, and no line. */
const BREAKS: ReadonlySet<string> = new Set(["page", "column"]);
const NOTES: ReadonlySet<string> = new Set(["footnoteReference", "endnoteReference"]);
const PICTURES: ReadonlySet<string> = new Set(["drawing", "pict", "object"]);

function marksOf(run: MarkupElement, paragraph: DocxStyle, own: DocxStyle): Set<Mark> {
  const isHeading = paragraph.level !== undefined; // which the reader makes bold by itself
  const marks = new Set<Mark>();
  // Where both the paragraph and its letters are slanted by their styles, the letters stand upright again.
  if (readSwitch(run, "b") ?? (!isHeading && paragraph.isBold !== own.isBold)) marks.add("b");
  if (readSwitch(run, "i") ?? (!isHeading && paragraph.isItalic !== own.isItalic)) marks.add("i");
  if (readSwitch(run, "u")) marks.add("u");
  if (readSwitch(run, "strike") ?? readSwitch(run, "dstrike")) marks.add("s");
  const height = valueAt(run, ["rPr", "vertAlign"]);
  if (height === "superscript") marks.add("sup");
  if (height === "subscript") marks.add("sub");
  return marks;
}

function turnField(turn: string | undefined, fields: Field[]): void {
  const last = fields.at(-1);
  if (turn === "begin") fields.push({ program: "", isResult: false });
  else if (turn === "separate" && last !== undefined) last.isResult = true;
  else if (turn === "end") fields.pop();
}

function addProgram(text: string, fields: Field[]): void {
  const last = fields.at(-1);
  if (last?.isResult === false) last.program += text;
}

/** A sign out of a font of signs. Of most only that font knows what they show, so a dot stands for them. */
function symbolOf(symbol: MarkupElement): string {
  const code = Number.parseInt(attributeOf(symbol, "char") ?? "", 16);
  const isPrivate = Number.isNaN(code) || (code >= 0xe000 && code <= 0xf8ff) || code > 0xffff;
  return isPrivate ? "\u2022" : String.fromCharCode(code);
}

function* picturesIn(
  part: MarkupElement,
  pictureOf: RunSource["pictureOf"],
): Generator<MarkupElement, void> {
  const [facts] = elementsIn(part, "docPr", ["txbxContent"]);
  const said = facts && attributeOf(facts, "descr");
  for (const [name, attribute] of [
    ["blip", "embed"],
    ["imagedata", "id"],
  ] as const) {
    for (const picture of elementsIn(part, name, ["txbxContent"])) {
      const path = pictureOf(attributeOf(picture, attribute) ?? "");
      if (path !== undefined) yield makeElement("img", { src: path, alt: said ?? "" });
    }
  }
}
