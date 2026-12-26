// The blocks of an ODT: paragraphs, headings, lists and tables, one after another as they stand in the file.
import { attributeOf, type Content, makeElement, type MarkupElement } from "@app/engines/books";
import { childrenOf } from "../look-inside.ts";
import { tidyLines, writeParagraph } from "../paragraphs.ts";
import type { ListWriter } from "./odt-lists.ts";
import { type PieceSource, readPieces } from "./odt-pieces.ts";
import type { OdtStyles } from "./odt-styles.ts";

/** What the blocks of a document need to know of it. */
export interface OdtSource extends PieceSource {
  readonly styles: OdtStyles;
  readonly writeLists: ListWriter;
}

/** The lists that the program makes of the headings and the like. The reader makes its own list of contents. */
const LEFT_OUT =
  /^(?:table-of-content|illustration-index|table-index|object-index|user-index|alphabetical-index|tracked-changes|forms|annotation|sequence-decls)$/;

/** Writes the blocks that stand in an element. It calls itself for what holds blocks again. */
export function writeOdtBlocks(holder: MarkupElement, source: OdtSource): Content {
  const blocks: Content[number][] = [];
  let lists: MarkupElement[] = [];
  const endLists = (): void => {
    if (lists.length === 0) return;
    blocks.push(...source.writeLists(lists, (item) => writeOdtBlocks(item, source)));
    lists = [];
  };
  for (const element of childrenOf(holder)) {
    if (LEFT_OUT.test(element.name)) continue;
    if (element.name === "list") lists.push(element);
    else {
      endLists();
      blocks.push(...writeBlock(element, source));
    }
  }
  endLists();
  return tidyLines(blocks);
}

function writeBlock(element: MarkupElement, source: OdtSource): Content {
  if (element.name === "p" || element.name === "h") return writeLine(element, source);
  if (element.name === "table") return writeTable(element, source);
  if (element.name === "frame") return writeLine(makeElement("p", {}, [element]), source);
  return writeOdtBlocks(element, source); // a part of the document, such as a section
}

function writeLine(element: MarkupElement, source: OdtSource): Content {
  const style = source.styles.styleOf("paragraph", attributeOf(element, "style-name"));
  if (style.isHidden) return [];
  const level =
    element.name === "h" ? Number(attributeOf(element, "outline-level") ?? "1") || 1 : style.level;
  const look = { ...style, level };
  const { pieces, boxes } = readPieces(element, look, source);
  const beside = boxes.map((box) =>
    makeElement("div", { class: "text-box" }, writeOdtBlocks(box, source)),
  );
  return [...writeParagraph(pieces, look), ...beside];
}

function writeTable(table: MarkupElement, source: OdtSource): Content {
  const rowsIn = (holder: MarkupElement): readonly MarkupElement[] =>
    childrenOf(holder).flatMap((child) => {
      if (child.name === "table-row") return [child];
      return /^table-(?:header-rows|rows|row-group)$/.test(child.name) ? rowsIn(child) : [];
    });
  const rows = rowsIn(table).map((row) =>
    makeElement(
      "tr",
      {},
      childrenOf(row, "table-cell").map((cell) => {
        const colspan = attributeOf(cell, "number-columns-spanned");
        const rowspan = attributeOf(cell, "number-rows-spanned");
        return makeElement("td", { colspan, rowspan }, writeOdtBlocks(cell, source));
      }),
    ),
  );
  return rows.length === 0 ? [] : [makeElement("table", {}, rows)];
}
