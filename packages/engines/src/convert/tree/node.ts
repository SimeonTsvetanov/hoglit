// The tree that every writer gets: the text of a chapter in clean elements, whatever format it came from.

/** One element. Its content stands in the order of the text. */
export interface BookElement {
  readonly name: string;
  /** By name, each once, with its characters as they are and not as they are written in markup. */
  readonly attributes: ReadonlyMap<string, string>;
  readonly content: readonly BookNode[];
}

/** An element, or a text between two. */
export type BookNode = BookElement | string;

const NO_ATTRIBUTES: ReadonlyMap<string, string> = new Map();

/** Makes an element. */
export function element(
  name: string,
  content: readonly BookNode[] = [],
  attributes: ReadonlyMap<string, string> = NO_ATTRIBUTES,
): BookElement {
  return { name, attributes, content };
}

/** Returns the text in an element and in those inside it. */
export function textIn({ content }: BookElement): string {
  return content.map((node) => (typeof node === "string" ? node : textIn(node))).join("");
}

/** Visits an element and every one inside it, in the order of the text. */
export function* elementsOf(root: BookElement): Generator<BookElement, void> {
  yield root;
  for (const node of root.content) if (typeof node !== "string") yield* elementsOf(node);
}

/** What a browser does not show at the edge of a line. A no-break space is a character, and no gap. */
const NO_GAP = /[^\t\n\f\r ]/;

/** Says whether a text is nothing but gaps. */
export const isGap = (text: string): boolean => !NO_GAP.test(text);

/** Returns where the first character of a text stands that is no gap, or -1 when it has none. */
export const firstLetterOf = (text: string): number => text.search(NO_GAP);
