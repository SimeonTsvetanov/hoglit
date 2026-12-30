// Writes blocks in the language of Word: paragraphs of runs, tables, and pictures with their size on the page.
import type { Size } from "@app/core/convert";
import type { Block, Inline, Look, TableBlock, TextBlock } from "../blocks/block.ts";
import type { Goal } from "../content/book-content.ts";
import type { KnownPicture } from "../pictures/picture-shelf.ts";
import { escapeXml } from "../tree/write-xhtml.ts";
import { PAGE } from "./word-files.ts";

/** What the text needs of the book. */
export interface WordParts {
  readonly findPicture: (name: string) => KnownPicture | undefined;
  readonly goalOf: (link: string) => Goal | undefined;
}

/** Writes blocks. */
export interface WordText {
  /** Writes one block of a chapter. */
  readonly block: (block: Block, chapter: number) => string;
  /** Writes the paragraph with which a chapter begins, on a page of its own, so that links find it. */
  readonly beginChapter: (chapter: number, isFirst: boolean) => string;
  /** Writes a picture alone on its page. */
  readonly page: (name: string) => string;
}

/** Points of a screen, and of a page in twentieths, in the unit in which Word measures pictures. */
const EMU = { perPixel: 9525, perTwip: 635 } as const;
const ROOM: Size = {
  width: (PAGE.width - 2 * PAGE.edge) * EMU.perTwip,
  // A little less than the page: with its paragraph a picture as high as the page would go on to the next one.
  height: (PAGE.height - 2 * PAGE.edge - 600) * EMU.perTwip,
};
/** A picture that says no size. */
const UNKNOWN: Size = { width: 400, height: 600 };

/** Creates the writer of one document. Each bookmark and picture in it has a number of its own. */
export function createWordText({ findPicture, goalOf }: WordParts): WordText {
  const marks = new Map<string, number>();
  let written = 0;
  let drawn = 0;
  // A name there has at most 40 characters, so that ids cannot be names.
  const markOf = ({ chapter, id }: Goal): string => {
    const key = `${String(chapter)} ${id ?? ""}`;
    const number = marks.get(key) ?? marks.size + 1;
    marks.set(key, number);
    return `mark${String(number)}`;
  };
  const bookmarks = (ids: readonly (string | undefined)[], chapter: number): string =>
    ids
      .map((id) => {
        written += 1;
        const number = String(written);
        return `<w:bookmarkStart w:id="${number}" w:name="${markOf({ chapter, id })}"/><w:bookmarkEnd w:id="${number}"/>`;
      })
      .join("");
  const writePicture = (name: string, alt: string): string => {
    const picture = findPicture(name);
    if (picture === undefined) return "";
    drawn += 1;
    return `<w:r>${drawing(picture, alt, drawn)}</w:r>`;
  };
  const writeInline = (inline: Inline): string => {
    if (inline.kind === "picture") return writePicture(inline.name, inline.alt);
    const { look } = inline;
    const run = writeRun(inline.text, look);
    const goal = look.link === undefined ? undefined : goalOf(look.link);
    return goal ? `<w:hyperlink w:anchor="${markOf(goal)}">${run}</w:hyperlink>` : run;
  };
  const writeLine = (content: readonly Inline[]): string => content.map(writeInline).join("");
  return {
    block: (block, chapter) => {
      if (block.kind === "rule") return RULE;
      if (block.kind === "table") {
        return (
          // Two tables without a paragraph between them would become one.
          `<w:p>${bookmarks(block.ids, chapter)}</w:p>${writeTable(block, writeLine)}`
        );
      }
      const mark =
        block.role.name === "item"
          ? `${writeRun(block.role.mark, undefined)}<w:r><w:tab/></w:r>`
          : "";
      return `<w:p>${paragraphLook(block)}${bookmarks(block.ids, chapter)}${mark}${writeLine(block.content)}</w:p>`;
    },
    beginChapter: (chapter, isFirst) =>
      `<w:p><w:pPr>${isFirst ? "" : "<w:pageBreakBefore/>"}<w:spacing w:after="0" w:line="20" w:lineRule="exact"/></w:pPr>` +
      `${bookmarks([undefined], chapter)}</w:p>`,
    page: (name) => `<w:p><w:pPr><w:jc w:val="center"/></w:pPr>${writePicture(name, "")}</w:p>`,
  };
}

/** A line across the page is three stars in the middle. */
const RULE = `<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t>* * *</w:t></w:r></w:p>`;

function writeTable(
  { rows }: TableBlock,
  writeLine: (content: readonly Inline[]) => string,
): string {
  if (rows.length === 0) return "";
  const width = Math.max(1, ...rows.map(({ cells }) => cells.length));
  const column = Math.floor((PAGE.width - 2 * PAGE.edge) / width);
  const cell = (content: readonly Inline[]): string =>
    `<w:tc><w:tcPr><w:tcW w:w="${String(column)}" w:type="dxa"/></w:tcPr><w:p>${writeLine(content)}</w:p></w:tc>`;
  const lines = rows.map(({ cells }) => {
    const all = Array.from({ length: width }, (_, index) => cells[index] ?? []);
    return `<w:tr>${all.map(cell).join("")}</w:tr>`;
  });
  const grid = `<w:gridCol w:w="${String(column)}"/>`.repeat(width);
  return `<w:tbl>${TABLE_LOOK}<w:tblGrid>${grid}</w:tblGrid>${lines.join("")}</w:tbl><w:p/>`;
}

const EDGES = ["top", "left", "bottom", "right", "insideH", "insideV"]
  .map((edge) => `<w:${edge} w:val="single" w:sz="4" w:space="0" w:color="auto"/>`)
  .join("");
const TABLE_LOOK = `<w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>${EDGES}</w:tblBorders></w:tblPr>`;

/** The order of the parts is fixed: style, indent, alignment. */
function paragraphLook({ role, align, isQuote }: TextBlock): string {
  const parts: string[] = [];
  if (role.name === "heading") parts.push(`<w:pStyle w:val="Heading${String(role.level)}"/>`);
  else if (isQuote) parts.push(`<w:pStyle w:val="Quote"/>`);
  if (role.name === "item") {
    const left = String(role.depth * 400);
    parts.push(
      `<w:tabs><w:tab w:val="left" w:pos="${left}"/></w:tabs><w:ind w:left="${left}" w:hanging="400"/>`,
    );
  }
  if (align !== undefined) parts.push(`<w:jc w:val="${align === "justify" ? "both" : align}"/>`);
  return parts.length === 0 ? "" : `<w:pPr>${parts.join("")}</w:pPr>`;
}

/** The order of the parts is fixed here too. */
function writeRun(text: string, look: Look | undefined): string {
  const parts = look && [
    ...(look.isCode
      ? [`<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New" w:cs="Courier New"/>`]
      : []),
    ...(look.isBold ? ["<w:b/>"] : []),
    ...(look.isItalic ? ["<w:i/>"] : []),
    ...(look.isStruck ? ["<w:strike/>"] : []),
    ...(look.isUnderlined ? [`<w:u w:val="single"/>`] : []),
    ...(look.shift === undefined
      ? []
      : [`<w:vertAlign w:val="${look.shift === "up" ? "superscript" : "subscript"}"/>`]),
  ];
  const properties =
    parts === undefined || parts.length === 0 ? "" : `<w:rPr>${parts.join("")}</w:rPr>`;
  const lines = text
    .split("\n")
    .map((line) => `<w:t xml:space="preserve">${escapeXml(line)}</w:t>`);
  return `<w:r>${properties}${lines.join("<w:br/>")}</w:r>`;
}

const DRAWING = "http://schemas.openxmlformats.org/drawingml/2006";

/** Returns the id under which the document knows the file of a picture. */
export const relationOf = (file: string): string => file.replace(/\..*$/, "").replace("-", "");

function drawing({ file, size = UNKNOWN }: KnownPicture, alt: string, number: number): string {
  const whole = { width: size.width * EMU.perPixel, height: size.height * EMU.perPixel };
  const part = Math.min(1, ROOM.width / whole.width, ROOM.height / whole.height);
  const [x, y] = [whole.width, whole.height].map((length) => String(Math.round(length * part)));
  const own = `id="${String(number)}" name="${file}"`;
  return (
    `<w:drawing><wp:inline xmlns:wp="${DRAWING}/wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0">` +
    `<wp:extent cx="${x ?? ""}" cy="${y ?? ""}"/><wp:docPr ${own} descr="${escapeXml(alt)}"/>` +
    `<a:graphic xmlns:a="${DRAWING}/main"><a:graphicData uri="${DRAWING}/picture">` +
    `<pic:pic xmlns:pic="${DRAWING}/picture"><pic:nvPicPr><pic:cNvPr ${own}/><pic:cNvPicPr/></pic:nvPicPr>` +
    `<pic:blipFill><a:blip r:embed="${relationOf(file)}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
    `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${x ?? ""}" cy="${y ?? ""}"/></a:xfrm>` +
    `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>` +
    `</wp:inline></w:drawing>`
  );
}
