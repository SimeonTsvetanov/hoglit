// The blocks of a DOCX: paragraphs, headings, lists and tables, one after another as they stand in the file.
import { type Content, makeElement, type MarkupElement } from "@app/engines/books";
import { childAt, valueAt } from "../look-inside.ts";
import { type ListLine, nestLists } from "../nest-lists.ts";
import { isBlank, type ParagraphLook, tidyLines, writeParagraph } from "../paragraphs.ts";
import { joinPieces, type Piece } from "../pieces.ts";
import type { CountParagraph } from "./docx-numbering.ts";
import { place, type ReadRuns } from "./docx-runs.ts";
import { type DocxStyle, readAlign, readOutline } from "./docx-styles.ts";
import { unwrap } from "./unwrap.ts";

/** What the blocks of a document need to know of it. */
export interface BlockSource {
  readonly styleOf: (id: string | undefined) => DocxStyle;
  readonly count: CountParagraph;
  readonly readRuns: ReadRuns;
}

/** Writes the blocks that stand in an element: in the body, in a cell, in a note. It calls itself for a cell. */
export function writeBlocks(holder: MarkupElement, source: BlockSource): Content {
  const blocks: Content[number][] = [];
  let lines: ListLine[] = [];
  let places: Piece[] = [];
  const endList = (): void => {
    if (lines.length > 0) blocks.push(...nestLists(lines));
    lines = [];
  };
  for (const element of unwrap(holder)) {
    if (element.name === "bookmarkStart") places.push(place(element));
    if (element.name === "tbl") {
      endList();
      blocks.push(...writeTable(element, source));
    }
    if (element.name !== "p") continue;
    const { line, written } = writeLine(element, places, source);
    places = [];
    if (line === undefined) endList();
    else lines.push(line);
    blocks.push(...written);
  }
  endList();
  return tidyLines(blocks);
}

/** What becomes of a paragraph: a line of a list, or blocks. */
interface WrittenLine {
  readonly line?: ListLine;
  readonly written: Content;
}

function writeLine(
  paragraph: MarkupElement,
  places: readonly Piece[],
  source: BlockSource,
): WrittenLine {
  const facts = childAt(paragraph, "pPr");
  const style = source.styleOf(facts && valueAt(facts, ["pStyle"]));
  const number = source.count(numberingOf(facts, style));
  if (style.isContents) return { written: [] };
  const { pieces, boxes } = source.readRuns(paragraph, style);
  const all = [...places, ...pieces];
  const beside = boxes.map((box) =>
    makeElement("div", { class: "text-box" }, writeBlocks(box, source)),
  );
  const look = lookOf(facts, style);
  if (number === undefined || isBlank(joinPieces(all))) {
    return { written: [...writeParagraph(all, look), ...beside] };
  }
  if (look.level === undefined && number.isUsual) {
    return { line: { ...number, content: [...joinPieces(all), ...beside] }, written: [] };
  }
  // HTML would write another number than the document has, so it stands in the text.
  const label: Piece = { node: `${number.label} `, marks: new Set() };
  return {
    written: [...writeParagraph(number.label === "" ? all : [label, ...all], look), ...beside],
  };
}

/** A paragraph can take itself out of the list of its style, with the number 0. */
function numberingOf(
  facts: MarkupElement | undefined,
  style: DocxStyle,
): MarkupElement | undefined {
  const own = facts && childAt(facts, "numPr");
  if (own === undefined || valueAt(own, ["numId"]) !== undefined) return own ?? style.numbering;
  // It says only how deep it stands, and the style says in which list.
  const list = style.numbering && childAt(style.numbering, "numId");
  return list && makeElement("numPr", {}, [...own.content, list]);
}

function lookOf(facts: MarkupElement | undefined, style: DocxStyle): ParagraphLook {
  const align = facts && childAt(facts, "jc") ? readAlign(facts) : style.align;
  return { ...style, align, level: style.level ?? readOutline(facts) };
}

function writeTable(table: MarkupElement, source: BlockSource): Content {
  /** By the column where it began, the cell above that goes on downwards. */
  const open = new Map<number, { rows: number }>();
  const rows = unwrap(table)
    .filter(({ name }) => name === "tr")
    .map((row) => {
      let column = 0;
      const cells = [];
      for (const cell of unwrap(row).filter(({ name }) => name === "tc")) {
        const width = Math.max(1, Number(valueAt(cell, ["tcPr", "gridSpan"])) || 1);
        const merge = childAt(cell, "tcPr", "vMerge");
        const above = open.get(column);
        const goesOn = merge !== undefined && valueAt(cell, ["tcPr", "vMerge"]) !== "restart";
        if (goesOn && above !== undefined) above.rows += 1;
        else {
          const own = { rows: 1, width, content: writeBlocks(cell, source) };
          cells.push(own);
          if (merge === undefined) open.delete(column);
          else open.set(column, own);
        }
        column += width;
      }
      return cells;
    });
  // Written at the end, because only then is known how far down each cell reaches.
  const lines = rows.map((cells) =>
    makeElement(
      "tr",
      {},
      cells.map(({ rows: down, width, content }) =>
        makeElement("td", { colspan: spanOf(width), rowspan: spanOf(down) }, content),
      ),
    ),
  );
  return lines.length === 0 ? [] : [makeElement("table", {}, lines)];
}

const spanOf = (count: number): string | undefined => (count > 1 ? String(count) : undefined);
