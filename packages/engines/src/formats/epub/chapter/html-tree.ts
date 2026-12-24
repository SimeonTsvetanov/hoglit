// A chapter as it is written for the pages: the tree between `translate-chapter.ts`, which makes it out of the file of the
// book, and `write-chapter.ts`, which turns it into HTML and counts it.

/** One element. What is in it stands in the order of the file, a text as text. */
export interface HtmlElement {
  readonly name: string;
  /** By name, each once. */
  readonly attributes: ReadonlyMap<string, string>;
  readonly content: readonly HtmlNode[];
}

/** An id that is not written, where it would stand. It is kept because links, contents and printed pages may lead there. */
export interface HtmlMark {
  readonly mark: string;
}

/** An element, a mark, or a text between two. */
export type HtmlNode = HtmlElement | HtmlMark | string;

/** Returns the text in an element and in those inside it. */
export function textOfHtml({ content }: HtmlElement): string {
  const texts: string[] = [];
  // All into one list: joined in each element, the text of the innermost would be copied once for each around it.
  const collect = (node: HtmlNode): void => {
    if (typeof node === "string") texts.push(node);
    else if ("content" in node) node.content.forEach(collect);
  };
  content.forEach(collect);
  return texts.join("");
}

/** What a browser does not show at the edge of a line. A no-break space is a character, and no gap. */
const NO_GAP = /[^\t\n\f\r ]/;

/** Returns where the first character of a text stands that is no gap, or -1 when it has none. */
export function findFirstCharacter(text: string): number {
  return text.search(NO_GAP);
}

/** Says whether a text is nothing but gaps. */
export function isBlank(text: string): boolean {
  return findFirstCharacter(text) === -1;
}
