// The contents of an EPUB, twice: the list of today (nav.xhtml) and the older one (toc.ncx), which many e-ink readers still ask for.
import type { ContentsLine } from "../content/book-content.ts";
import { escapeXml } from "../tree/write-xhtml.ts";
import { chapterFile } from "./names.ts";

/** What both lists tell. */
export interface ContentsParts {
  readonly title: string;
  readonly language: string;
  readonly labels: { readonly contents: string; readonly cover: string };
  /** At least one line. */
  readonly lines: readonly ContentsLine[];
  /** The file whose page shows the cover. */
  readonly coverPage: string | undefined;
  /** The id that the package file gives the book. */
  readonly bookId: string;
}

/** Writes the address of a place in the book. */
export const addressOf = ({ chapter, id }: Pick<ContentsLine, "chapter" | "id">): string =>
  `${chapterFile(chapter)}${id === undefined ? "" : `#${id}`}`;

/** Writes nav.xhtml. */
export function writeNav({ title, language, labels, lines, coverPage }: ContentsParts): string {
  const list = nest(lines, {
    open: "<ol>",
    close: "</ol>",
    line: (line) => `<li><a href="${addressOf(line)}">${escapeXml(line.title)}</a>`,
    end: "</li>",
  });
  const [first] = lines;
  // The contents themselves are not among them: a list that is no page of the book may not be named there.
  const landmarks = [
    ...(coverPage === undefined ? [] : [landmark("cover", coverPage, labels.cover)]),
    ...(first === undefined ? [] : [landmark("bodymatter", addressOf(first), title)]),
  ];
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<!DOCTYPE html>`,
    `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${language}" xml:lang="${language}">`,
    `<head><meta charset="UTF-8"/><title>${escapeXml(labels.contents)}</title></head>`,
    `<body>`,
    `<nav epub:type="toc" id="toc"><h1>${escapeXml(labels.contents)}</h1>${list}</nav>`,
    `<nav epub:type="landmarks" hidden="hidden"><ol>${landmarks.join("")}</ol></nav>`,
    `</body></html>`,
  ].join("\n");
}

const landmark = (type: string, href: string, text: string): string =>
  `<li><a epub:type="${type}" href="${href}">${escapeXml(text)}</a></li>`;

/** Writes toc.ncx. */
export function writeNcx({ title, language, lines, bookId }: ContentsParts): string {
  const depth = Math.max(...lines.map((line) => line.depth)) + 1;
  const list = nest(lines, {
    open: "",
    close: "",
    line: (line, index) => {
      const number = String(index + 1);
      return (
        `<navPoint id="nav-${number}" playOrder="${number}"><navLabel><text>${escapeXml(line.title)}</text>` +
        `</navLabel><content src="${addressOf(line)}"/>`
      );
    },
    end: "</navPoint>",
  });
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1" xml:lang="${language}">`,
    `<head><meta name="dtb:uid" content="${bookId}"/><meta name="dtb:depth" content="${String(depth)}"/>`,
    `<meta name="dtb:totalPageCount" content="0"/><meta name="dtb:maxPageNumber" content="0"/></head>`,
    `<docTitle><text>${escapeXml(title)}</text></docTitle>`,
    `<navMap>${list}</navMap>`,
    `</ncx>`,
  ].join("\n");
}

/** How a list and its lines are written. */
interface ListForm {
  readonly open: string;
  readonly close: string;
  /** The line without its end, because the lines under it stand in it. */
  readonly line: (line: ContentsLine, index: number) => string;
  readonly end: string;
}

/** Writes the lines, those that are deeper inside the one above them. None is more than one step deeper than that. */
export function nest(lines: readonly ContentsLine[], { open, close, line, end }: ListForm): string {
  const parts: string[] = [];
  let depth = -1;
  for (const [index, one] of lines.entries()) {
    if (one.depth > depth) parts.push(open);
    else parts.push(end, `${close}${end}`.repeat(depth - one.depth));
    depth = one.depth;
    parts.push(line(one, index));
  }
  if (depth >= 0) parts.push(end, `${close}${end}`.repeat(depth), close);
  return parts.join("");
}
