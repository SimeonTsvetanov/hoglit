// What every kind of plain text becomes before it is cut into chapters: blocks one after another, as HTML names them, with a heading
// for each title. So only the reading of a kind is its own, and chapters, contents and links are the same for all.
import { makeElement, type MarkupElement } from "@app/engines/books";

/** What stands in an element, or in a whole book. */
export type Content = MarkupElement["content"];

/** A book as it was written. */
export interface WrittenText {
  /** The kind, as the records name it. */
  readonly format: "txt" | "md" | "html" | "sfb";
  /** Empty when the text names none: then the shelf shows the name of the file. */
  readonly title: string;
  readonly authors: readonly string[];
  readonly language?: string | undefined;
  /** From `h1` to `h6` for titles. */
  readonly blocks: Content;
  /** The style sheets that the file brings itself. */
  readonly styles?: readonly string[];
}

/** Makes an element, for texts whose marks are no HTML. */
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
