// Makes office documents for a test: a DOCX and an ODT, each a ZIP with a few files in XML.
import type { Files } from "./files.ts";
import { packZip } from "./pack-book.ts";
import { deflateFile, storeFile, writeZip } from "./zip.ts";

/** What a made DOCX holds. What is left out is right, or not there. */
export interface DocxParts {
  /** What stands in the body of the document. */
  readonly body?: string;
  /** What stands in the list of styles, beside "Heading1", "Heading2" and "Title". */
  readonly styles?: string;
  /** The list of numberings. */
  readonly numbering?: string;
  /** The footnotes, by their id. */
  readonly footnotes?: string;
  /** What the document says of itself. */
  readonly facts?: string;
  /** The pictures. The one called "a.png" has the id "a.png". */
  readonly media?: Readonly<Record<string, Uint8Array<ArrayBuffer>>>;
}

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const R = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const KINDS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

const headingStyle = (number: number): string =>
  `<w:style w:type="paragraph" w:styleId="Heading${String(number)}"><w:name w:val="heading ${String(number)}"/>` +
  `<w:pPr><w:outlineLvl w:val="${String(number - 1)}"/></w:pPr><w:rPr><w:b/></w:rPr></w:style>`;

/** Packs a DOCX. */
export function makeDocx({
  body = "<w:p><w:r><w:t>Once there was a sea.</w:t></w:r></w:p>",
  styles = "",
  numbering = "",
  footnotes = "",
  facts = "<dc:title>The sea</dc:title><dc:creator>Mira Hill</dc:creator>",
  media = {},
}: DocxParts = {}): Uint8Array<ArrayBuffer> {
  const pictures = Object.keys(media).map((name) => [name, "image", `media/${name}`] as const);
  const own = [
    ["s", "styles", "styles.xml"],
    ["n", "numbering", "numbering.xml"],
    ["f", "footnotes", "footnotes.xml"],
    ...pictures,
  ] as const;
  return packZip(
    encode({
      "[Content_Types].xml": `${HEAD}<Types/>`,
      "_rels/.rels": relations([
        ["d", "officeDocument", "word/document.xml"],
        ["c", "metadata/core-properties", "docProps/core.xml"],
      ]),
      "docProps/core.xml": `${HEAD}<cp:coreProperties>${facts}</cp:coreProperties>`,
      "word/document.xml": `${HEAD}<w:document ${W} ${R}><w:body>${body}<w:sectPr/></w:body></w:document>`,
      "word/_rels/document.xml.rels": relations(own),
      "word/styles.xml":
        `${HEAD}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault></w:docDefaults>` +
        `<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/></w:style>` +
        `${headingStyle(1)}${headingStyle(2)}${styles}</w:styles>`,
      "word/numbering.xml": `${HEAD}<w:numbering ${W}>${numbering}</w:numbering>`,
      "word/footnotes.xml": `${HEAD}<w:footnotes ${W}>${footnotes}</w:footnotes>`,
      ...Object.fromEntries(
        Object.entries(media).map(([name, bytes]) => [`word/media/${name}`, bytes]),
      ),
    }),
  );
}

function relations(list: readonly (readonly [id: string, kind: string, target: string])[]): string {
  const lines = list.map(
    ([id, kind, target]) => `<Relationship Id="${id}" Type="${KINDS}/${kind}" Target="${target}"/>`,
  );
  return `${HEAD}<Relationships>${lines.join("")}</Relationships>`;
}

/** What a made ODT holds. What is left out is right, or not there. */
export interface OdtParts {
  /** What stands in the text. */
  readonly text?: string;
  /** The styles that a program has made for this text. */
  readonly automatic?: string;
  /** The styles with a name. */
  readonly styles?: string;
  readonly facts?: string;
  /** The files that are locked with a password have a line in this list. */
  readonly list?: string;
  /** By their name in the folder "Pictures". */
  readonly pictures?: Readonly<Record<string, Uint8Array<ArrayBuffer>>>;
}

const ODF = ["office", "text", "style", "table", "draw", "meta"]
  .map((name) => `xmlns:${name}="urn:${name}"`)
  .join(" ");

/** The first file of every ODT, stored as it is, so that a program finds the words at a fixed place. */
const ODT_TYPE = storeFile("mimetype", Buffer.from("application/vnd.oasis.opendocument.text"));

/** Packs an ODT. */
export function makeOdt({
  text = "<text:p>Once there was a sea.</text:p>",
  automatic = "",
  styles = "",
  facts = "<dc:title>The sea</dc:title><meta:initial-creator>Mira Hill</meta:initial-creator>",
  list = "",
  pictures = {},
}: OdtParts = {}): Uint8Array<ArrayBuffer> {
  const files = encode({
    "META-INF/manifest.xml": `${HEAD}<manifest:manifest>${list}</manifest:manifest>`,
    "meta.xml": `${HEAD}<office:document-meta ${ODF}><office:meta>${facts}</office:meta></office:document-meta>`,
    "styles.xml": `${HEAD}<office:document-styles ${ODF}><office:styles>${styles}</office:styles></office:document-styles>`,
    "content.xml":
      `${HEAD}<office:document-content ${ODF}><office:automatic-styles>${automatic}</office:automatic-styles>` +
      `<office:body><office:text>${text}</office:text></office:body></office:document-content>`,
    ...Object.fromEntries(
      Object.entries(pictures).map(([name, bytes]) => [`Pictures/${name}`, bytes]),
    ),
  });
  const packed = [...files].map(([path, bytes]) => deflateFile(path, bytes));
  return writeZip([ODT_TYPE, ...packed]);
}

function encode(files: Readonly<Record<string, string | Uint8Array<ArrayBuffer>>>): Files {
  const encoder = new TextEncoder();
  return new Map(
    Object.entries(files).map(([path, content]) => [
      path,
      typeof content === "string" ? encoder.encode(content) : content,
    ]),
  );
}
