// The tree of an XML file of a book, and the three questions that this engine asks it. `read-markup.ts` makes it.

/** One element of a file. Its content stands in the order of the file, a text as text. */
export interface MarkupElement {
  /** Without a prefix: `title` for `<dc:title>`. */
  readonly name: string;
  /** Everything behind the name as it is written, for {@link attributeOf}. */
  readonly attributes: string;
  readonly content: readonly (MarkupElement | string)[];
}

/** The names with which every XML file may write a character. Any other name stays as it is written: `&nbsp;`. */
const ENTITIES: ReadonlyMap<string, string> = new Map([
  ["amp", "&"],
  ["lt", "<"],
  ["gt", ">"],
  ["quot", '"'],
  ["apos", "'"],
]);
const ENTITY = /&(?:#(\d{1,7})|#[xX]([\da-fA-F]{1,6})|(amp|lt|gt|quot|apos));/g;
const LAST_CODE_POINT = 0x10ffff;

/**
 * Turns `&amp;` and `&#1078;` into the characters they stand for.
 *
 * @remarks
 * `cleanText` in `core.library` does the same once more, for HTML that a program left in a title. Here it is XML, which
 * knows five names only, and this engine needs nothing else of the library.
 */
export function decodeEntities(text: string): string {
  return text.replace(ENTITY, (written: string, decimal?: string, hex?: string, name?: string) => {
    if (name !== undefined) return ENTITIES.get(name) ?? written;
    const code = decimal === undefined ? Number.parseInt(hex ?? "", 16) : Number(decimal);
    return code > LAST_CODE_POINT ? written : String.fromCodePoint(code);
  });
}

/**
 * One attribute: its name, after a prefix that is left out, and its value in quotes. A name is tried only where one can
 * begin; else a tag of one endless word would be read again from each of its letters.
 */
const ATTRIBUTE = /(?<![^\s"'])(?:[^\s=/"'<>:]+:)?([^\s=/"'<>:]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

/**
 * Returns the value of an attribute, or `undefined` when the element has none of that name.
 *
 * @param name - Without a prefix: `role` also finds `opf:role`.
 */
export function attributeOf({ attributes }: MarkupElement, name: string): string | undefined {
  for (const [, written, double, single] of attributes.matchAll(ATTRIBUTE)) {
    if (written === name) return decodeEntities(double ?? single ?? "");
  }
  return undefined;
}

/** Visits everything inside an element, in the order of the file, but not what is in an element of the names left out. */
function* walk(
  { content }: MarkupElement,
  leftOut: readonly string[] = [],
): Generator<MarkupElement | string, void> {
  const waiting = content.toReversed();
  for (let next = waiting.pop(); next !== undefined; next = waiting.pop()) {
    yield next;
    if (typeof next === "string" || leftOut.includes(next.name)) continue;
    for (let index = next.content.length - 1; index >= 0; index -= 1) {
      waiting.push(next.content[index] ?? "");
    }
  }
}

/** Returns every element of this name inside another one, however deep, in the order of the file. */
export function elementsIn(element: MarkupElement, name: string): readonly MarkupElement[] {
  return [...walk(element)].filter(
    (inside): inside is MarkupElement => typeof inside !== "string" && inside.name === name,
  );
}

/**
 * Returns the text inside an element, that of the elements in it too. Nothing is trimmed.
 *
 * @param leftOut - The names of elements whose text is not for a reader, such as `script`.
 */
export function textOf(element: MarkupElement, leftOut?: readonly string[]): string {
  return [...walk(element, leftOut)].filter((inside) => typeof inside === "string").join("");
}
