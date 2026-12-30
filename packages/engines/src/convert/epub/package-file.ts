// The file that says what an EPUB is and what it is made of. It follows EPUB 3.3 and says twice what older readers look for in
// another place: the cover and the series.
import type { Wishes } from "../wishes.ts";
import type { BookContent } from "../content/book-content.ts";
import { escapeXml } from "../tree/write-xhtml.ts";
import { NAV_FILE, NCX_FILE } from "./names.ts";

/** One file of the book. */
export interface Item {
  readonly id: string;
  readonly href: string;
  readonly mediaType: string;
  /** Such as "nav" or "svg". */
  readonly properties?: string | undefined;
}

/** What the package file tells. */
export interface PackageParts {
  readonly about: BookContent["about"];
  readonly wishes: Pick<Wishes, "labels" | "made">;
  /** All files but the two lists of contents, which stand in every book. */
  readonly items: readonly Item[];
  /** The ids of the chapters in the order in which they are read. */
  readonly spine: readonly string[];
  /** The id of the picture on the cover. */
  readonly coverPicture: string | undefined;
  /** The file whose page shows the cover. */
  readonly coverPage: string | undefined;
  /** Which way the pages follow one another. */
  readonly direction: BookContent["direction"];
  /** The file with which the text begins. */
  readonly textBegins: string;
}

/** What a book gets that does not say its language: an empty one lets some stores refuse the file. */
const NO_LANGUAGE = "und";
const LANGUAGE = /^[a-z]{2,3}(?:-[a-z\d]{2,8})*$/i;

/** Returns the language of a book in the form that a file has to have. */
export const languageOf = ({ language }: Pick<BookContent["about"], "language">): string =>
  language !== undefined && LANGUAGE.test(language) ? language : NO_LANGUAGE;

/** Writes the package file. */
export function writePackage(parts: PackageParts): string {
  const { items, spine, wishes, coverPage, textBegins } = parts;
  const files: readonly Item[] = [
    { id: "nav", href: NAV_FILE, mediaType: "application/xhtml+xml", properties: "nav" },
    { id: "ncx", href: NCX_FILE, mediaType: "application/x-dtbncx+xml" },
    ...items,
  ];
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="book-id">`,
    ...writeMetadata(parts),
    `<manifest>`,
    ...files.map(writeItem),
    `</manifest>`,
    `<spine toc="ncx"${parts.direction === "rtl" ? ` page-progression-direction="rtl"` : ""}>`,
    ...spine.map((id) => `<itemref idref="${id}"/>`),
    `</spine>`,
    `<guide>`,
    ...(coverPage === undefined
      ? []
      : [
          `<reference type="cover" title="${escapeXml(wishes.labels.cover)}" href="${coverPage}"/>`,
        ]),
    `<reference type="toc" title="${escapeXml(wishes.labels.contents)}" href="${NAV_FILE}"/>`,
    `<reference type="text" title="${escapeXml(titleOf(parts.about))}" href="${textBegins}"/>`,
    `</guide>`,
    `</package>`,
  ].join("\n");
}

/** A book has to have a title in its file. */
export const titleOf = ({ title }: Pick<BookContent["about"], "title">): string =>
  title.replaceAll(/\s+/g, " ").trim() || "–";

function writeMetadata({ about, wishes, coverPicture }: PackageParts): readonly string[] {
  const authors = about.authors
    .map((author) => author.replaceAll(/\s+/g, " ").trim())
    .filter(Boolean);
  return [
    `<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">`,
    `<dc:identifier id="book-id">urn:uuid:${wishes.made.id}</dc:identifier>`,
    `<dc:title>${escapeXml(titleOf(about))}</dc:title>`,
    `<dc:language>${languageOf(about)}</dc:language>`,
    ...authors.flatMap((author, index) => {
      const id = `author-${String(index + 1)}`;
      return [
        `<dc:creator id="${id}">${escapeXml(author)}</dc:creator>`,
        `<meta refines="#${id}" property="role" scheme="marc:relators">aut</meta>`,
      ];
    }),
    `<meta property="dcterms:modified">${wishes.made.at.toISOString().slice(0, 19)}Z</meta>`,
    ...writeSeries(about.series),
    ...(coverPicture === undefined ? [] : [`<meta name="cover" content="${coverPicture}"/>`]),
    `</metadata>`,
  ];
}

function writeSeries(series: BookContent["about"]["series"]): readonly string[] {
  if (series === undefined) return [];
  const name = escapeXml(series.name);
  const number = series.number === undefined ? undefined : String(series.number);
  return [
    `<meta property="belongs-to-collection" id="series">${name}</meta>`,
    `<meta refines="#series" property="collection-type">series</meta>`,
    `<meta name="calibre:series" content="${name}"/>`,
    ...(number === undefined
      ? []
      : [
          `<meta refines="#series" property="group-position">${number}</meta>`,
          `<meta name="calibre:series_index" content="${number}"/>`,
        ]),
  ];
}

function writeItem({ id, href, mediaType, properties }: Item): string {
  const further = properties === undefined ? "" : ` properties="${properties}"`;
  return `<item id="${id}" href="${href}" media-type="${mediaType}"${further}/>`;
}
