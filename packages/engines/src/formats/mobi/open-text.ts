// What an opened text is, whichever of the two kinds of MOBI it comes from. The chapters, the pictures and the contents are then read in
// the same way.
import type { ContentsLine, MarkupElement } from "@app/engines/books";

/** The text of a book, in chapters. */
export interface OpenText {
  readonly chapterCount: number;
  /** Reads the tree of a chapter. Its addresses are those that `goalAt` and `pictureAt` take. */
  readonly readTree: (chapter: number) => MarkupElement;
  /** Returns the chapter and the element at an address, or `undefined` when the book has no such place. */
  readonly goalAt: (address: string) => { chapter: number; id: string } | undefined;
  /** Returns which picture stands at an address, counted from the first one. */
  readonly pictureAt: (address: string) => number | undefined;
  readonly contents: readonly ContentsLine<string>[];
  /** Returns the style sheets of a chapter. */
  readonly stylesOf: (chapter: MarkupElement) => readonly string[];
}

/** Changes the attributes of every element in a tree. */
export function changeElements(
  element: MarkupElement,
  change: (element: MarkupElement) => MarkupElement,
): MarkupElement {
  const changed = change(element);
  // It calls itself, which is safe because `readHtml` makes no tree deeper than a hundred.
  const content = changed.content.map((node) =>
    typeof node === "string" ? node : changeElements(node, change),
  );
  return { ...changed, content };
}
