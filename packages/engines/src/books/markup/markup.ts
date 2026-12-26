// The tree of a file of a book, and the questions that this engine asks it. `read-markup.ts` makes it.
import { decodeEntities } from "./entities.ts";

/** One element of a file. Its content stands in the order of the file, a text as text. */
export interface MarkupElement {
  /** Without a prefix: `title` for `<dc:title>`. */
  readonly name: string;
  /** Everything behind the name as it is written, for {@link attributeOf}. */
  readonly attributes: string;
  readonly content: readonly (MarkupElement | string)[];
}

/**
 * One attribute: its prefix, its name and its value, which old HTML writes without quotes or leaves out. A name is tried only
 * where one can begin; else a tag of one endless word would be read again from each of its letters.
 */
const ATTRIBUTE =
  /(?<![^\s"'])(?:([^\s=/"'<>:]+):)?([^\s=/"'<>:]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;

/** One attribute of an element, with its characters decoded. */
export interface MarkupAttribute {
  /** `epub` for `epub:type`; empty without one. */
  readonly prefix: string;
  /** In small letters, because HTML makes no difference: `href` for `HREF`. */
  readonly name: string;
  /** Empty when nothing is written. */
  readonly value: string;
}

/** Reads the attributes of an element, one after another as they are written. */
export function* attributesOf({ attributes }: MarkupElement): Generator<MarkupAttribute, void> {
  for (const [, prefix = "", name = "", double, single, bare] of attributes.matchAll(ATTRIBUTE)) {
    yield {
      prefix,
      name: name.toLowerCase(),
      value: decodeEntities(double ?? single ?? bare ?? ""),
    };
  }
}

/**
 * Returns the value of an attribute, or `undefined` when the element has none of that name.
 *
 * @param name - Without a prefix, and in any capitals: `role` also finds `opf:role`.
 */
export function attributeOf(element: MarkupElement, name: string): string | undefined {
  const wanted = name.toLowerCase();
  for (const attribute of attributesOf(element)) {
    if (attribute.name === wanted) return attribute.value;
  }
  return undefined;
}

/** Visits everything inside an element, in the order of the file, but not what is in an element of the names left out. */
export function* walk(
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

/**
 * Returns every element of this name inside another one, however deep, in the order of the file.
 *
 * @param leftOut - The names of elements that are not looked into. With `["li"]` a list gives its own lines, and not those of
 * the lists in it.
 */
export function elementsIn(
  element: MarkupElement,
  name: string,
  leftOut?: readonly string[],
): readonly MarkupElement[] {
  return [...walk(element, leftOut)].filter(
    (inside): inside is MarkupElement => typeof inside !== "string" && inside.name === name,
  );
}

/**
 * Returns the text inside an element, that of the elements in it too. Nothing is trimmed.
 *
 * @param leftOut - The names of elements whose text is not wanted.
 */
export function textOf(element: MarkupElement, leftOut?: readonly string[]): string {
  return [...walk(element, leftOut)].filter((inside) => typeof inside === "string").join("");
}

/**
 * Makes an element, for a format whose files are no HTML and are translated into it.
 *
 * @param attributes - By name. One without a value is left out.
 */
export function makeElement(
  name: string,
  attributes: Readonly<Record<string, string | undefined>> = {},
  content: MarkupElement["content"] = [],
): MarkupElement {
  const written = Object.entries(attributes).flatMap(([key, value]) =>
    value === undefined
      ? []
      : `${key}="${value.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}"`,
  );
  return { name, attributes: written.join(" "), content };
}
