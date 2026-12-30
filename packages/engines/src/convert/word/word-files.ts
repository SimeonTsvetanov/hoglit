// The files of a Word document that are the same in every book, or nearly: what is in it, and what each style looks like.
// ISO/IEC 29500 says which there have to be.
import { escapeXml } from "../tree/write-xhtml.ts";

const HEAD = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
/** The namespace of the text, `w:`. */
export const WORD = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
/** The namespace of what one file says of another, `r:`. */
export const RELATIONS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PACKAGE = "http://schemas.openxmlformats.org/package/2006";
const DOCUMENT_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml";

/** A page of A5 in twentieths of a point, the size of a book. */
export const PAGE = { width: 8391, height: 11906, edge: 1000 } as const;

/** Writes what kind of file each one is, by its ending. */
export function writeTypes(pictureTypes: ReadonlyMap<string, string>): string {
  const pictures = [...pictureTypes].map(
    ([ending, type]) => `<Default Extension="${ending}" ContentType="${type}"/>`,
  );
  return (
    `${HEAD}<Types xmlns="${PACKAGE}/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>${pictures.join("")}` +
    `<Override PartName="/word/document.xml" ContentType="${DOCUMENT_TYPE}.document.main+xml"/>` +
    `<Override PartName="/word/styles.xml" ContentType="${DOCUMENT_TYPE}.styles+xml"/>` +
    `<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>` +
    `</Types>`
  );
}

/** Leads from the file to the document. */
export const ROOT_RELATIONS =
  `${HEAD}<Relationships xmlns="${PACKAGE}/relationships">` +
  `<Relationship Id="rId1" Type="${RELATIONS}/officeDocument" Target="word/document.xml"/>` +
  `<Relationship Id="rId2" Type="${PACKAGE}/relationships/metadata/core-properties" Target="docProps/core.xml"/>` +
  `</Relationships>`;

/** Leads from the document to its styles and pictures. */
export function writeRelations(
  pictures: readonly { readonly id: string; readonly file: string }[],
): string {
  const lines = pictures.map(
    ({ id, file }) => `<Relationship Id="${id}" Type="${RELATIONS}/image" Target="media/${file}"/>`,
  );
  return (
    `${HEAD}<Relationships xmlns="${PACKAGE}/relationships">` +
    `<Relationship Id="styles" Type="${RELATIONS}/styles" Target="styles.xml"/>${lines.join("")}</Relationships>`
  );
}

/** What a program shows about the document. */
export interface WordAbout {
  readonly title: string;
  readonly authors: readonly string[];
  readonly language: string;
  readonly madeAt: Date;
}

/** Writes who wrote the book and what it is called. */
export function writeCore({ title, authors, language, madeAt }: WordAbout): string {
  const time = `${madeAt.toISOString().slice(0, 19)}Z`;
  return (
    `${HEAD}<cp:coreProperties xmlns:cp="${PACKAGE}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" ` +
    `xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">` +
    `<dc:title>${escapeXml(title)}</dc:title><dc:creator>${escapeXml(authors.join("; "))}</dc:creator>` +
    `<dc:language>${language}</dc:language>` +
    `<dcterms:created xsi:type="dcterms:W3CDTF">${time}</dcterms:created>` +
    `<dcterms:modified xsi:type="dcterms:W3CDTF">${time}</dcterms:modified></cp:coreProperties>`
  );
}

/** In half points, from the first level of a heading to the sixth. */
const HEADINGS = [36, 30, 26, 24, 22, 22] as const;

const paragraphStyle = (id: string, name: string, inside: string): string =>
  `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/>` +
  `<w:next w:val="Normal"/><w:qFormat/>${inside}</w:style>`;

/** Writes the styles, among them the headings by which Word shows the contents. */
export function writeStyles(language: string): string {
  const headings = HEADINGS.map((size, index) => {
    const level = String(index + 1);
    const inside =
      `<w:pPr><w:keepNext/><w:spacing w:before="360" w:after="160"/><w:ind w:firstLine="0"/><w:jc w:val="left"/>` +
      `<w:outlineLvl w:val="${String(index)}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${String(size)}"/></w:rPr>`;
    return paragraphStyle(`Heading${level}`, `heading ${level}`, inside);
  });
  const quote = paragraphStyle(
    "Quote",
    "Quote",
    `<w:pPr><w:ind w:left="500" w:right="500"/></w:pPr>`,
  );
  return (
    `${HEAD}<w:styles xmlns:w="${WORD}"><w:docDefaults><w:rPrDefault><w:rPr>` +
    `<w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:cs="Times New Roman" w:eastAsia="Georgia"/>` +
    `<w:sz w:val="22"/><w:lang w:val="${language === "und" ? "en-US" : language}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr>` +
    `<w:spacing w:after="80" w:line="288" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>` +
    `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>` +
    `<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr>` +
    `<w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:left w:w="108" w:type="dxa"/><w:right w:w="108" w:type="dxa"/>` +
    `</w:tblCellMar></w:tblPr></w:style>${headings.join("")}${quote}</w:styles>`
  );
}
