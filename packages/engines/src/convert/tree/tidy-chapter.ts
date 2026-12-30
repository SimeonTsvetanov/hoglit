// Makes the clean tree of a chapter out of its HTML. The text stays letter by letter, because the places of the contents are counted
// in it; only what stands around it changes, and only where a strict reader would refuse it.
import {
  attributeOf,
  attributesOf,
  elementsIn,
  type MarkupElement,
  readHtml,
} from "@app/engines/books";
import {
  BLOCKS,
  EMPTY,
  HOLDS_NO_BLOCK,
  nameToday,
  ONLY_IN,
  OWN_LOOKS,
  PARTS_OF,
} from "./element-names.ts";
import { drawingAttribute, drawingElement, NAMESPACES } from "./drawing-names.ts";
import { type BookElement, type BookNode, element, elementsOf, isGap } from "./node.ts";
import { idToday, tidyAttributes } from "./tidy-attributes.ts";

/** Characters that no XML file may hold, not even written as a number. */
const NOT_IN_XML =
  // eslint-disable-next-line no-control-regex -- because these are the characters that have to go
  /[\0-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g;

/** Reads the HTML of a chapter, as a publication gives it, into the clean tree of its body. */
export function tidyChapter(html: string): BookElement {
  const file = readHtml(html);
  const [body] = elementsIn(file, "body");
  const ids = new Set<string>();
  const content = tidyContent((body ?? file).content, { parent: "body", isInLink: false });
  const names = { old: "body", now: "body" };
  const attributes = body === undefined ? undefined : tidyAttributes(attributesOf(body), names);
  return withOwnIds(element("body", content, attributes), ids);
}

/** Where an element stands. */
interface Place {
  readonly parent: string;
  /** A link inside a link is none. */
  readonly isInLink: boolean;
}

function tidyContent(content: MarkupElement["content"], place: Place): readonly BookNode[] {
  return content.flatMap((node) =>
    typeof node === "string" ? tidyText(node) : tidyElement(node, place),
  );
}

/** A character that XML forbids becomes one that shows a gap in the text, so that everything behind it keeps its place. */
const tidyText = (text: string): string => text.replace(NOT_IN_XML, "\ufffd");

function tidyElement(old: MarkupElement, { parent, isInLink }: Place): readonly BookNode[] {
  if (NAMESPACES.has(old.name)) return [tidyDrawing(old)];
  const now = nameIn(parent, old.name);
  if (now === "a" && isInLink) return tidyContent(old.content, { parent, isInLink });
  const attributes = tidyAttributes(attributesOf(old), { old: old.name, now });
  if (now === "img") return tidyPicture(attributes);
  if (EMPTY.has(now)) return [element(now, [], attributes)];
  const content = tidyContent(old.content, { parent: now, isInLink: isInLink || now === "a" });
  return [fitContent(element(now, content, attributes))];
}

/** A line of a list outside a list is a box like any other. */
function nameIn(parent: string, name: string): string {
  const now = nameToday(name);
  return ONLY_IN.get(now)?.has(parent) === false ? "div" : now;
}

/** Without a picture there is only the text that stands for it. */
function tidyPicture(attributes: Map<string, string>): readonly BookNode[] {
  if (!attributes.has("data-picture")) return [];
  if (!attributes.has("alt")) attributes.set("alt", "");
  return [element("img", [], attributes)];
}

/** Changes an element that holds what it may not hold. What is in it is right already. */
function fitContent(node: BookElement): BookElement {
  const parts = PARTS_OF.get(node.name);
  if (parts !== undefined) {
    const isRight = (inside: BookNode): boolean =>
      typeof inside === "string" ? isGap(inside) : parts.may.has(inside.name);
    const content = node.content.map((inside) =>
      isRight(inside) ? inside : element(parts.else, [inside], BARE_LINE),
    );
    return { ...node, content };
  }
  if (!HOLDS_NO_BLOCK.has(node.name) || !node.content.some(isBlock)) return node;
  // A box looks like nothing, so it takes over what the element looked like.
  const attributes = new Map(node.attributes);
  const looks = [OWN_LOOKS.get(node.name), attributes.get("style")].filter(Boolean).join(";");
  if (looks !== "") attributes.set("style", looks);
  return { ...node, name: "div", attributes };
}

/** What only had to be put into a line of a list gets no dot of its own. */
const BARE_LINE: ReadonlyMap<string, string> = new Map([["style", "list-style:none"]]);

/** Whether something is a block, or a link around one. */
function isBlock(node: BookNode): boolean {
  if (typeof node === "string") return false;
  return (
    BLOCKS.has(node.name) || (["a", "ins", "del"].includes(node.name) && node.content.some(isBlock))
  );
}

/**
 * A drawing or a formula, whose names need their large letters. A drawing that is only the frame of one picture, as around most
 * covers, becomes that picture: many e-ink readers draw no drawing at all, and the cover stays empty.
 */
function tidyDrawing(old: MarkupElement): BookElement {
  const pictures = elementsIn(old, "image");
  const [picture] = pictures;
  const name = picture && attributeOf(picture, "data-picture");
  if (name !== undefined && pictures.length === 1 && !hasMoreThanAPicture(old)) {
    const id = attributeOf(old, "id");
    const attributes = new Map([
      ["data-picture", name],
      ["alt", ""],
    ]);
    return element("img", [], id === undefined ? attributes : attributes.set("id", idToday(id)));
  }
  return copyDrawing(old);
}

const FRAMES: ReadonlySet<string> = new Set(["svg", "g", "image"]);

const hasMoreThanAPicture = (drawing: MarkupElement): boolean =>
  drawing.content.some((node) =>
    typeof node === "string" ? !isGap(node) : !FRAMES.has(node.name) || hasMoreThanAPicture(node),
  );

function copyDrawing({ name, content, attributes }: MarkupElement): BookElement {
  const own = new Map<string, string>();
  for (const attribute of attributesOf({ name, content, attributes })) {
    if (attribute.prefix !== "") continue;
    const value = attribute.name === "id" ? idToday(attribute.value) : attribute.value;
    own.set(drawingAttribute(attribute.name), value);
  }
  const copied = content.map((node) =>
    typeof node === "string" ? tidyText(node) : copyDrawing(node),
  );
  return element(drawingElement(name), copied, own);
}

/** Of two elements with the same id the first keeps it, as in a browser. */
function withOwnIds(root: BookElement, taken: Set<string>): BookElement {
  const id = root.attributes.get("id");
  let { attributes } = root;
  if (id !== undefined && taken.has(id)) {
    attributes = new Map([...attributes].filter(([name]) => name !== "id"));
  } else if (id !== undefined) taken.add(id);
  const content = root.content.map((node) =>
    typeof node === "string" ? node : withOwnIds(node, taken),
  );
  return { ...root, attributes, content };
}

/** Returns the ids that stand in a chapter. */
export function idsIn(chapter: BookElement): ReadonlySet<string> {
  const ids = [...elementsOf(chapter)].map(({ attributes }) => attributes.get("id"));
  return new Set(ids.filter((id) => id !== undefined));
}
