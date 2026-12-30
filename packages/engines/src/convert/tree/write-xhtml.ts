// Writes the clean tree as XHTML, the language of the chapters of an EPUB, in which every element is closed and every value quoted.
import { NAMESPACES } from "./drawing-names.ts";
import { EMPTY } from "./element-names.ts";
import type { BookElement, BookNode } from "./node.ts";

/** What no file of XML may have, however it is written. A title of a broken book can. */
const FORBIDDEN =
  // eslint-disable-next-line no-control-regex -- because these are the characters that have to go
  /[\0-\x08\v\f\x0e-\x1f\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

/** Writes a text so that no character in it can begin a tag, end a value or stand for another one. */
export function escapeXml(text: string): string {
  return text
    .replaceAll(FORBIDDEN, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("\r", "&#13;");
}

/** Says for the name of a picture or a link which attributes are written in its place. None: it is left out. */
export type WriteName = (name: string) => Readonly<Record<string, string>>;

/** How the names in a chapter become addresses. */
export interface AddressWriters {
  readonly picture: WriteName;
  readonly link: WriteName;
}

/** Writes nodes one after the other. */
export function writeXhtml(nodes: readonly BookNode[], addresses: AddressWriters): string {
  return nodes
    .map((node) => (typeof node === "string" ? escapeXml(node) : writeElement(node, addresses)))
    .join("");
}

function writeElement(node: BookElement, addresses: AddressWriters): string {
  // A picture that nothing can show is left out, and not a frame without one.
  const picture = node.attributes.get("data-picture");
  if (picture !== undefined && Object.keys(addresses.picture(picture)).length === 0) return "";
  const attributes = writeAttributes(node, addresses);
  if (EMPTY.has(node.name)) return `<${node.name}${attributes}/>`;
  return `<${node.name}${attributes}>${writeXhtml(node.content, addresses)}</${node.name}>`;
}

function writeAttributes({ name, attributes }: BookElement, addresses: AddressWriters): string {
  const space = NAMESPACES.get(name);
  const written: (readonly [string, string])[] = space === undefined ? [] : [["xmlns", space]];
  for (const [key, value] of attributes) {
    if (key === "data-picture") written.push(...Object.entries(addresses.picture(value)));
    else if (key === "data-link") written.push(...Object.entries(addresses.link(value)));
    // Older programs know only the name with the prefix.
    else if (key === "lang") written.push(["lang", value], ["xml:lang", value]);
    else written.push([key, value]);
  }
  return written.map(([key, value]) => ` ${key}="${escapeXml(value)}"`).join("");
}
