// What a text becomes before it is cut into chapters, whatever format it came from: blocks one after another, as HTML names them, with a
// heading for each title. So only the reading of a format is its own, and chapters, contents, notes and links are the same for all.
import { makeElement, type MarkupElement } from "../markup/markup.ts";

/** What stands in an element, or in a whole book. */
export type Content = MarkupElement["content"];

/** A book as it was written. */
export interface WrittenText {
  /** The kind, as the records name it: "txt", "docx". */
  readonly format: string;
  /** Empty when the text names none: then the shelf shows the name of the file. */
  readonly title: string;
  readonly authors: readonly string[];
  readonly language?: string | undefined;
  /** From `h1` to `h6` for titles. */
  readonly blocks: Content;
  /** Its style sheets. An address in them leads nowhere. */
  readonly styles: readonly string[];
  /** Notes that stand nowhere in the blocks, by the id to which a link leads. Each comes to the end of the chapter that asks for it. */
  readonly notes?: ReadonlyMap<string, WrittenNote>;
}

/** A note, and the mark in the text that leads to it. */
export interface WrittenNote {
  readonly mark: string;
  readonly blocks: Content;
}

/** Makes an element with a class, for texts whose marks are no HTML. */
export function write(
  name: string,
  className: string | undefined,
  content: Content,
): MarkupElement {
  return makeElement(name, { class: className }, content);
}

/** Puts `<br>` between lines that belong together. */
export function joinLines(lines: readonly Content[]): Content {
  return lines.flatMap((line, index) => (index === 0 ? line : [makeElement("br"), ...line]));
}
