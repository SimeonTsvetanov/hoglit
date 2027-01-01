// The blocks of a document while they are collected: of the text itself, or of a note or a box in it. RTF and DOC write a text as one long
// line with signs in it for the end of a paragraph, of a cell and of a row, and this makes blocks of it.
import { type Content, makeElement } from "@app/engines/books";
import { type ListLine, nestLists } from "./nest-lists.ts";
import { isBlank, type ParagraphLook, tidyLines, writeParagraph } from "./paragraphs.ts";
import { joinPieces, type Piece, withoutMark } from "./pieces.ts";
import { readLabel } from "./read-label.ts";

/** What the file says of a paragraph. */
export interface StoryParagraph extends ParagraphLook {
  readonly isInTable: boolean;
  /** How deep it stands in a list. */
  readonly depth: number;
  /** A line of the list of contents that a program has made. The reader makes its own. */
  readonly isContents?: boolean;
}

/** A text that grows paragraph by paragraph. */
export class Story {
  readonly #blocks: Content[number][] = [];
  #pieces: Piece[] = [];
  /** What stands in front of a line of a list. */
  #label = "";
  #lines: ListLine[] = [];
  #cell: Content[number][] = [];
  #cells: Content[] = [];
  #rows: (readonly Content[])[] = [];
  #beside: Content[number][] = [];

  /** Whether something stands in the paragraph that is open. */
  get hasText(): boolean {
    return this.#pieces.length > 0;
  }

  add(piece: Piece): void {
    this.#pieces.push(piece);
  }

  addToLabel(text: string): void {
    this.#label += text;
  }

  /** Puts blocks behind the paragraph that is open: a box that hangs at it. */
  putBeside(blocks: Content): void {
    this.#beside.push(makeElement("div", { class: "text-box" }, blocks));
  }

  endParagraph(look: StoryParagraph): void {
    // The reader makes a heading bold by itself.
    const pieces =
      look.level === undefined
        ? this.#pieces
        : this.#pieces.map((piece) => ({ ...piece, marks: withoutMark(piece.marks, "b") }));
    const label = this.#label.trim();
    const [beside, target] = [this.#beside, look.isInTable ? this.#cell : this.#blocks];
    [this.#pieces, this.#label, this.#beside] = [[], "", []];
    if (look.isContents) return;
    if (!look.isInTable) this.#endTable();
    const line =
      label === "" || look.level !== undefined || look.isInTable
        ? undefined
        : readLabel(label, this.#lineBefore(look.depth));
    if (line !== undefined) {
      this.#lines.push({ ...line, depth: look.depth, content: [...joinPieces(pieces), ...beside] });
      return;
    }
    this.#endList();
    const labelled =
      label === "" ? pieces : [{ node: `${label} `, marks: new Set<never>() }, ...pieces];
    target.push(...writeParagraph(labelled, look), ...beside);
  }

  endCell(look: StoryParagraph): void {
    this.#endList();
    if (this.#hasMore() || this.#cell.length === 0) this.endParagraph({ ...look, isInTable: true });
    const cell = tidyLines(this.#cell);
    this.#cells.push(cell.length === 1 && isBlank(cell) ? [] : cell);
    this.#cell = [];
  }

  endRow(): void {
    if (this.#cells.length > 0) this.#rows.push(this.#cells);
    this.#cells = [];
  }

  /** Ends the text and returns its blocks. */
  finish(look: StoryParagraph): Content {
    if (this.#hasMore()) this.endParagraph(look);
    this.#blocks.push(...this.#cell); // of a table that nobody has ended
    this.endRow();
    this.#endTable();
    this.#endList();
    return tidyLines(this.#blocks);
  }

  /** The line before the next one in the same list, over deeper ones between them. */
  #lineBefore(depth: number): ListLine | undefined {
    const before = this.#lines.findLast((line) => line.depth <= depth);
    return before?.depth === depth ? before : undefined;
  }

  #hasMore(): boolean {
    return this.#pieces.length > 0 || this.#beside.length > 0 || this.#label !== "";
  }

  #endList(): void {
    if (this.#lines.length > 0) this.#blocks.push(...nestLists(this.#lines));
    this.#lines = [];
  }

  #endTable(): void {
    if (this.#rows.length === 0) return;
    this.#endList();
    const rows = this.#rows.map((cells) =>
      makeElement(
        "tr",
        {},
        cells.map((cell) => makeElement("td", {}, cell)),
      ),
    );
    this.#blocks.push(makeElement("table", {}, rows));
    this.#rows = [];
  }
}
