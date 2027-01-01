// Finds the lines of a page. A PDF knows only where each piece of a line stands.
import type { PlacedLine } from "@app/engines/books";

/** A piece of a line, as `getTextContent` of pdf.js gives it. */
export interface TextPiece {
  readonly str: string;
  /** Behind it the next line begins. */
  readonly hasEOL: boolean;
  /** The last two of its six numbers say where the piece begins: across from the left, and up from the bottom of the page. */
  readonly transform: readonly number[];
  readonly width: number;
  /** Of its letters. 0 in a piece that holds only the end of a line. */
  readonly height: number;
}

/** Joins the pieces of a page to its lines. One without letters is left out. */
export function joinPieces(pieces: readonly TextPiece[]): readonly PlacedLine[] {
  const lines: PlacedLine[] = [];
  let open: TextPiece[] = [];
  const close = (): void => {
    const text = open.map(({ str }) => str).join("");
    const first = open.find(({ str }) => str.trim() !== "");
    open = [];
    if (first === undefined) return;
    const [, , , , left = 0, bottom = 0] = first.transform;
    lines.push({ text: text.replace(/\s+/g, " ").trim(), left, bottom, height: first.height });
  };
  for (const piece of pieces) {
    open.push(piece);
    if (piece.hasEOL) close();
  }
  close();
  return lines;
}
