// The inside of a paragraph of an ODT: letters with their look, links, pictures and notes.
import {
  attributeOf,
  type Content,
  elementsIn,
  makeElement,
  type MarkupElement,
  textOf,
} from "@app/engines/books";
import { childAt } from "../look-inside.ts";
import type { NoteMarks } from "../note-marks.ts";
import { markPlace } from "../paragraphs.ts";
import type { Mark, Piece } from "../pieces.ts";
import type { OdtStyle } from "./odt-styles.ts";

/** What the letters of a document need to know of it. */
export interface PieceSource {
  readonly styleOf: (name: string | undefined) => OdtStyle;
  /** Whether a picture with this address can be shown. */
  readonly isShown: (address: string) => boolean;
  /** Keeps the element of a note, and returns its id. */
  readonly keepNote: (note: MarkupElement) => string;
  readonly notes: NoteMarks;
}

/** What was found in a paragraph. */
export interface FoundPieces {
  readonly pieces: readonly Piece[];
  /** The boxes with a text of their own that hang at it. */
  readonly boxes: readonly MarkupElement[];
}

/** What stands around a letter. */
interface Around {
  readonly marks: ReadonlySet<Mark>;
  readonly goal: string | undefined;
}

/** What is no text of the document: remarks, what was taken out, and what a program needs. */
const LEFT_OUT: ReadonlySet<string> = new Set([
  ..."annotation annotation-end change change-start change-end".split(" "),
  ..."tracked-changes title desc event-listeners forms custom-shape-enhanced".split(" "),
]);

/** Reads the inside of a paragraph. */
export function readPieces(
  paragraph: MarkupElement,
  style: OdtStyle,
  source: PieceSource,
): FoundPieces {
  const pieces: Piece[] = [];
  const boxes: MarkupElement[] = [];
  /** It calls itself for a part in a part, and no tree is deeper than a hundred. */
  const readAll = (content: Content, around: Around): void => {
    for (const node of content) {
      if (typeof node === "string") pieces.push({ node: node.replaceAll(/\s+/g, " "), ...around });
      else if (!LEFT_OUT.has(node.name)) readOne(node, around);
    }
  };
  const readOne = (element: MarkupElement, around: Around): void => {
    const written = signOf(element);
    if (written !== undefined) pieces.push({ node: written, ...around });
    else if (element.name === "span") {
      const own = source.styleOf(attributeOf(element, "style-name"));
      if (!own.isHidden) readAll(element.content, { ...around, marks: mix(around.marks, own) });
    } else if (element.name === "a") {
      const goal = goalOf(attributeOf(element, "href"));
      readAll(element.content, { ...around, goal: goal ?? around.goal });
    } else if (element.name === "note") {
      const mark = source.notes.ask(source.keepNote(element));
      if (mark !== undefined) pieces.push({ node: mark, marks: new Set() });
    } else if (element.name === "frame") {
      const picture = pictureIn(element, source.isShown);
      if (picture !== undefined) pieces.push({ node: picture, ...around });
      boxes.push(...elementsIn(element, "text-box", ["text-box"]));
    } else readAll(element.content, around);
  };
  // The reader makes a heading bold by itself.
  readAll(paragraph.content, {
    marks: style.level === undefined ? mix(new Set(), style) : new Set(),
    goal: undefined,
  });
  return { pieces: joinSpaces(pieces), boxes };
}

/** Returns what an element without content stands for. */
function signOf(element: MarkupElement): Piece["node"] | undefined {
  if (element.name === "s") return " ";
  if (element.name === "tab") return "\u2003";
  if (element.name === "line-break") return makeElement("br");
  if (element.name === "soft-page-break") return "";
  const isPlace = /^(?:bookmark|bookmark-start|reference-mark|reference-mark-start)$/.test(
    element.name,
  );
  return isPlace ? markPlace(attributeOf(element, "name") ?? "") : undefined;
}

function mix(marks: ReadonlySet<Mark>, style: OdtStyle): ReadonlySet<Mark> {
  const mixed = new Set(marks);
  for (const [mark, isOn] of style.marks) {
    if (isOn) mixed.add(mark);
    else mixed.delete(mark);
  }
  return mixed;
}

/** "#place", or "#The storm|outline" for a heading, which has no id. */
function goalOf(address: string | undefined): string | undefined {
  if (address?.startsWith("#") !== true || address.includes("|")) return undefined;
  return address.slice(1);
}

/** A frame can hold the same picture in several forms, the best one first. */
function pictureIn(
  frame: MarkupElement,
  isShown: PieceSource["isShown"],
): MarkupElement | undefined {
  const said = childAt(frame, "desc") ?? childAt(frame, "title");
  for (const image of elementsIn(frame, "image", ["text-box"])) {
    const address = (attributeOf(image, "href") ?? "").replace(/^\.\//, "");
    if (isShown(address)) {
      return makeElement("img", { src: address, alt: said === undefined ? "" : textOf(said) });
    }
  }
  return undefined;
}

/** Of two spaces with a tag between them only the first is one, as the standard says. */
function joinSpaces(pieces: readonly Piece[]): readonly Piece[] {
  let endsWithSpace = true;
  return pieces.map((piece) => {
    if (typeof piece.node !== "string") {
      endsWithSpace = piece.node.name === "br";
      return piece;
    }
    const node = endsWithSpace && piece.node.startsWith(" ") ? piece.node.slice(1) : piece.node;
    if (node !== "") endsWithSpace = node.endsWith(" ");
    return { ...piece, node };
  });
}
