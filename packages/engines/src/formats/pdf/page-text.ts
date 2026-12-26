// Finds the paragraphs of a page. A PDF knows only where each piece of a line stands, and neither words that were cut at the end of a
// line nor paragraphs.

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

interface Line {
  readonly text: string;
  readonly left: number;
  readonly bottom: number;
  readonly height: number;
}

/** Between two lines of a paragraph is less than so many times the usual step from line to line. */
const LARGEST_STEP = 1.4;
/** Letters that differ by more than this share are those of a heading or of a note. */
const OTHER_SIZE = 0.15;
/** A first line stands in by this share of its height or more. */
const SMALLEST_INDENT = 0.8;

/** Returns the paragraphs of a page in the order of its file, each as one line of text. */
export function findParagraphs(pieces: readonly TextPiece[]): readonly string[] {
  const lines = joinLines(pieces);
  const step = usualStep(lines);
  const paragraphs: string[] = [];
  for (const [index, line] of lines.entries()) {
    const before = lines[index - 1];
    const last = paragraphs.at(-1);
    if (before === undefined || last === undefined || isNewParagraph(before, line, step)) {
      paragraphs.push(line.text);
    } else {
      paragraphs[paragraphs.length - 1] = joinTexts(last, line.text);
    }
  }
  return paragraphs;
}

function joinLines(pieces: readonly TextPiece[]): readonly Line[] {
  const lines: Line[] = [];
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

/** The step from line to line: one that a quarter of the lines at least keep to. A page of short paragraphs has more gaps than steps. */
function usualStep(lines: readonly Line[]): number {
  const steps = lines
    .map((line, index) => (lines[index - 1]?.bottom ?? line.bottom) - line.bottom)
    .filter((step) => step > 0)
    .sort((one, other) => one - other);
  return steps[Math.floor((steps.length - 1) / 4)] ?? 0;
}

function isNewParagraph(before: Line, line: Line, usual: number): boolean {
  const step = before.bottom - line.bottom;
  const isOtherSize = Math.abs(line.height - before.height) > before.height * OTHER_SIZE;
  const isIndented = line.left - before.left > line.height * SMALLEST_INDENT;
  // Up again: the next column, whose first line goes on where the last one ended.
  if (step < 0) return isOtherSize;
  return isOtherSize || isIndented || step > usual * LARGEST_STEP;
}

/** Joins two lines, and a word that was cut between them. "-" before a capital letter belongs to the word. */
function joinTexts(before: string, line: string): string {
  if (/\p{L}[-\u00AD]$/u.test(before) && /^\p{Ll}/u.test(line)) return before.slice(0, -1) + line;
  return `${before} ${line}`;
}
