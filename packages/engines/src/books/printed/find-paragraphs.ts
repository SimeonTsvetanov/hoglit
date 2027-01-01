// Finds the paragraphs of a page that is printed already. Such a page knows only where each line stands, and neither words that were cut at
// the end of a line nor paragraphs.

/** A line of a printed page. */
export interface PlacedLine {
  readonly text: string;
  readonly left: number;
  /** Up from the bottom of the page. */
  readonly bottom: number;
  /** Of its letters. */
  readonly height: number;
}

/** Between two lines of a paragraph is less than so many times the usual step from line to line. */
const LARGEST_STEP = 1.4;
/** Letters that differ by more than this share are those of a heading or of a note. */
const OTHER_SIZE = 0.15;
/** A first line stands in by this share of its height or more. */
const SMALLEST_INDENT = 0.8;

/**
 * Returns the paragraphs of a page, each as one line of text. The lines stand in the order in which they are read.
 *
 * @param otherSize - From which share on letters count as larger or smaller. More, where the height of a line depends on its letters.
 */
export function findParagraphs(
  lines: readonly PlacedLine[],
  otherSize = OTHER_SIZE,
): readonly string[] {
  const step = usualStep(lines);
  const paragraphs: string[] = [];
  for (const [index, line] of lines.entries()) {
    const before = lines[index - 1];
    const last = paragraphs.at(-1);
    const isNew = before === undefined || isNewParagraph([before, line], step, otherSize);
    if (isNew || last === undefined) paragraphs.push(line.text);
    else paragraphs[paragraphs.length - 1] = joinCutTexts(last, line.text);
  }
  return paragraphs;
}

/** The step from line to line: one that a quarter of the lines at least keep to. A page of short paragraphs has more gaps than steps. */
function usualStep(lines: readonly PlacedLine[]): number {
  const steps = lines
    .map((line, index) => (lines[index - 1]?.bottom ?? line.bottom) - line.bottom)
    .filter((step) => step > 0)
    .sort((one, other) => one - other);
  return steps[Math.floor((steps.length - 1) / 4)] ?? 0;
}

function isNewParagraph(
  [before, line]: readonly [PlacedLine, PlacedLine],
  usual: number,
  otherSize: number,
): boolean {
  const step = before.bottom - line.bottom;
  const isOtherSize = Math.abs(line.height - before.height) > before.height * otherSize;
  const isIndented = line.left - before.left > line.height * SMALLEST_INDENT;
  // Up again: the next column, whose first line goes on where the last one ended.
  if (step < 0) return isOtherSize;
  return isOtherSize || isIndented || step > usual * LARGEST_STEP;
}

/** Joins two lines, and a word that was cut between them. "-" before a capital letter belongs to the word. */
export function joinCutTexts(before: string, line: string): string {
  if (/\p{L}[-\u00AD]$/u.test(before) && /^\p{Ll}/u.test(line)) return before.slice(0, -1) + line;
  return `${before} ${line}`;
}
