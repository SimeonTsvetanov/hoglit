// What becomes of each element and attribute of a book. An EPUB is written in XHTML and laid out as HTML, where some
// elements are read in another way: everything behind a `<plaintext>` is text, and a `<body>` inside another one is none. A
// text that means one thing here and another in a browser would be counted wrong. So such names are written as another one.
//
// This is a translation and not the wall against a hostile book, which is the cleaning of `engine.pages`, the same for every
// format. Still nothing gets through that could run or fetch something: an element alone does neither, and of the attributes
// only those named here are translated, among them none with an address, a program or a style.
import type { MarkupAttribute } from "../markup/markup.ts";

/**
 * Elements that are left out with all that is in them, because no reader sees it: programs, what a browser shows only when it
 * cannot play something, the second form of a formula, and the title of a drawing, which is a hint and no text.
 */
export const LEFT_OUT: ReadonlySet<string> = new Set(
  (
    "head title base link meta style script template param source track area datalist input " +
    "iframe frameset frame noframes noembed audio video canvas " +
    "annotation annotation-xml desc metadata rp"
  ).split(" "),
);

/** Elements that are written under another name. An empty one means that only what is in it is written. */
const RENAMED: ReadonlyMap<string, string> = new Map([
  ["html", ""],
  ["body", ""],
  ["", ""],
  // Fields and buttons that would do nothing, and parts that hide their text until somebody taps.
  ...["form", "fieldset", "legend", "details", "summary", "dialog", "noscript"].map(
    (name) => [name, "div"] as const,
  ),
  ...["button", "select", "optgroup", "option", "textarea", "object", "embed", "applet"].map(
    (name) => [name, "span"] as const,
  ),
  ...["xmp", "listing", "plaintext"].map((name) => [name, "pre"] as const),
]);

/** The names that begin a tag in HTML. `<глава>` is an element in XML, and there only a text. */
const HTML_NAME = /^[a-z][a-z\d-]*$/;

/** Returns the name under which an element is written, or an empty one when only its content is. */
export function writtenName(name: string): string {
  return RENAMED.get(name) ?? (HTML_NAME.test(name) ? name : "span");
}

/** Where an element that shows a picture has the address of it. */
export const PICTURE_ADDRESS: ReadonlyMap<string, string> = new Map([
  ["img", "src"],
  ["image", "href"], // in a drawing
  ["object", "data"],
  ["embed", "src"],
]);

/** The parts of a table, and what may stand directly in each. A browser moves anything else in front of the table. */
export const TABLE_PARTS: ReadonlyMap<string, readonly string[]> = new Map([
  ["table", ["caption", "colgroup", "col", "thead", "tbody", "tfoot", "tr"]],
  ["colgroup", ["col"]],
  ["thead", ["tr"]],
  ["tbody", ["tr"]],
  ["tfoot", ["tr"]],
  ["tr", ["td", "th"]],
]);

/** Elements that end a word: the last one of a heading and the first one of the paragraph below it are two. */
export const WORD_BREAKS: ReadonlySet<string> = new Set(
  (
    "address article aside blockquote br caption center dd div dl dt figcaption figure footer h1 h2 h3 h4 h5 h6 " +
    "header hr li main nav ol p pre section table td th tr ul"
  ).split(" "),
);

/** The attributes that are translated. They say what a text is and how it stands. */
const TRANSLATED: ReadonlySet<string> = new Set(
  (
    "id class title role aria-label aria-hidden lang dir alt width height align valign border cellpadding " +
    "cellspacing colspan rowspan span start reversed value color size face " +
    // of drawings (SVG), in small letters like all names here: a browser that reads HTML makes "viewBox" of it again
    "viewbox preserveaspectratio x y x1 y1 x2 y2 cx cy r rx ry dx dy d points transform fill fill-opacity " +
    "fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-opacity opacity " +
    "text-anchor font-family font-size font-style font-weight " +
    // of formulas (MathML)
    "display displaystyle scriptlevel mathvariant stretchy fence separator accent lspace rspace linethickness"
  ).split(" "),
);
/** The colour of a drawing can be an address: `url(#shade)`. A "\" is another way to write a letter of it. */
const ADDRESS_IN_VALUE = /url\s*\(|\\/i;
/** The attributes whose value is a text for the reader, which may speak of anything. */
const TEXTS: ReadonlySet<string> = new Set(["title", "alt", "aria-label"]);

/**
 * Returns the name under which an attribute is written, or `undefined` when it is left out.
 *
 * @param element - The name of the element that has it.
 */
export function writtenAttribute(
  element: string,
  { prefix, name, value }: MarkupAttribute,
): string | undefined {
  if (prefix !== "") {
    return prefix === "xml" && name === "lang" ? "lang" : undefined;
  }
  // Elsewhere the type of a list would be that of a field or a file.
  if (name === "type" && element === "ol") return name;
  if (!TRANSLATED.has(name)) return undefined;
  return TEXTS.has(name) || !ADDRESS_IN_VALUE.test(value) ? name : undefined;
}
