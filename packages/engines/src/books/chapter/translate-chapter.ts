// Turns a chapter from the form of an EPUB, XHTML with addresses into the archive, into the HTML that a browser reads the
// same way everywhere. Text is never changed, joined or moved: it is written in the order of the file or, where no reader
// would see it, left out with its element.
import {
  attributeOf,
  attributesOf,
  elementsIn,
  type MarkupElement,
  walk,
} from "../markup/markup.ts";
import {
  LEFT_OUT,
  PICTURE_ADDRESS,
  TABLE_PARTS,
  writtenAttribute,
  writtenName,
} from "./html-names.ts";
import { type HtmlElement, type HtmlMark, type HtmlNode, isBlank } from "./html-tree.ts";
import { collectOwnStyles, type NameStyle } from "./own-styles.ts";

/** What stands in a chapter for the addresses in it. Only the book knows where they lead. */
export interface AddressNames {
  /** Returns the name of the picture at an address, or `undefined` when the book has none there. */
  readonly pictureAt: (address: string) => string | undefined;
  /** Returns the name of the link to an address, or `undefined` when it leads out of the book or nowhere. */
  readonly linkTo: (address: string) => string | undefined;
}

/** A chapter in HTML, not written yet. */
export interface TranslatedChapter {
  /** The attributes of the `html` element. */
  readonly attributes: ReadonlyMap<string, string>;
  readonly body: HtmlElement;
  /** One style sheet with what stood in the elements themselves, which now have a class for it. None when nothing did. */
  readonly ownStyles: readonly string[];
}

/** Translates a chapter, as `readHtml` gives it. One without a `body`, such as a drawing, is a body as a whole. */
export function translateChapter(chapter: MarkupElement, names: AddressNames): TranslatedChapter {
  const { nameStyle, writeStyles } = collectOwnStyles();
  const translate = createTranslator(names, nameStyle);
  const attributesOfFirst = (name: string): ReadonlyMap<string, string> => {
    const [element] = elementsIn(chapter, name);
    return element === undefined ? new Map() : translateAttributes(element, names, nameStyle);
  };
  const attributes = attributesOfFirst("html");
  const body = {
    name: "body",
    attributes: attributesOfFirst("body"),
    content: translate(chapter.content, false),
  };
  return { attributes, body, ownStyles: writeStyles() };
}

/** Translates what is in an element. `isInTable`: whether it is a table, or a part of one, in which each part is right. */
type Translate = (content: MarkupElement["content"], isInTable: boolean) => HtmlNode[];

function createTranslator(names: AddressNames, nameStyle: NameStyle): Translate {
  // It calls itself, which is safe because `readHtml` makes no tree deeper than a hundred.
  const translate: Translate = (content, isInTable) =>
    content.flatMap((node) =>
      typeof node === "string" ? node : translateElement(node, isInTable),
    );
  const translateElement = (element: MarkupElement, isInTable: boolean): HtmlNode[] => {
    if (LEFT_OUT.has(element.name) || attributeOf(element, "hidden") !== undefined) {
      return marksIn(element);
    }
    const isInOwnTable = element.name === "table" ? isSoundTable(element) : isInTable;
    const name = nameOf(element, isInOwnTable);
    const isPart = TABLE_PARTS.has(element.name);
    const content = (): HtmlNode[] => translate(element.content, isInOwnTable && isPart);
    if (name === "") return content();
    const attributes = translateAttributes(element, names, nameStyle);
    if (!attributes.has("data-picture")) {
      return [...markOfName(element), { name, attributes, content: content() }];
    }
    // What is in it is shown only where the picture is missing. Its marks stand beside an `img`, which can hold nothing.
    const picture = { name: name === "image" ? name : "img", attributes, content: [] };
    return [picture, ...marksIn(element)];
  };
  return translate;
}

/** Keeps the ids of what is left out: the mark of a printed page is often hidden. */
function marksIn(element: MarkupElement): HtmlMark[] {
  return [element, ...walk(element)].flatMap((node) => {
    if (typeof node === "string") return [];
    const id = attributeOf(node, "id");
    return [...(id === undefined ? [] : [{ mark: id }]), ...markOfName(node)];
  });
}

/** The old way to say where a link leads: `<a name="note">`. It is no id, and an `a` can have one beside it. */
function markOfName(element: MarkupElement): HtmlMark[] {
  const name = element.name === "a" ? attributeOf(element, "name") : undefined;
  return name === undefined ? [] : [{ mark: name }];
}

/** Everything that belongs in a table and nowhere else. */
const ONLY_IN_TABLES: ReadonlySet<string> = new Set([
  ...TABLE_PARTS.keys(),
  ...[...TABLE_PARTS.values()].flat(),
]);

function nameOf(element: MarkupElement, isInTable: boolean): string {
  // The parts of a broken table keep their text and its order as plain boxes. So do parts without a table.
  if (!isInTable && ONLY_IN_TABLES.has(element.name)) return "div";
  // A KEPUB puts each sentence into such an element. They say nothing, and are thousands in a chapter.
  if (element.name === "span" && attributeOf(element, "class") === "koboSpan") return "";
  return writtenName(element.name);
}

/** Says whether each part of a table stands where a browser expects it. */
function isSoundTable({ name, content }: MarkupElement): boolean {
  const allowed = TABLE_PARTS.get(name);
  if (allowed === undefined) return true; // because a cell may hold anything
  return content.every((node) =>
    typeof node === "string"
      ? isBlank(node)
      : LEFT_OUT.has(node.name) || (allowed.includes(node.name) && isSoundTable(node)),
  );
}

function translateAttributes(
  element: MarkupElement,
  names: AddressNames,
  nameStyle: NameStyle,
): ReadonlyMap<string, string> {
  const translated = new Map<string, string>();
  let ownClass: string | undefined;
  for (const attribute of attributesOf(element)) {
    const name = writtenAttribute(element.name, attribute);
    if (attribute.name === "style") ownClass ??= nameStyle(attribute.value);
    // Of two with one name the first counts, as in a browser.
    else if (name !== undefined && !translated.has(name)) translated.set(name, attribute.value);
  }
  if (ownClass !== undefined) {
    translated.set("class", `${translated.get("class") ?? ""} ${ownClass}`.trim());
  }
  return new Map([...translated, ...nameAddresses(element, names)]);
}

/** Returns the attributes that stand for the address of a picture or of a link, if the book knows where it leads. */
function* nameAddresses(
  element: MarkupElement,
  { pictureAt, linkTo }: AddressNames,
): Generator<readonly [string, string], void> {
  const source = PICTURE_ADDRESS.get(element.name);
  const picture = source === undefined ? undefined : attributeOf(element, source);
  const pictureName = picture === undefined ? undefined : pictureAt(picture);
  if (pictureName !== undefined) yield ["data-picture", pictureName];
  const link = element.name === "a" ? attributeOf(element, "href") : undefined;
  const linkName = link === undefined ? undefined : linkTo(link);
  if (linkName !== undefined) yield ["data-link", linkName];
}
