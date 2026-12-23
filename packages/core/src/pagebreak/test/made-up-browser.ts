// A browser made up for the tests: it fills pages with lines, as the columns of a real one do, and wraps a line that a
// break has cut anew. It knows nothing of the module, so it shows what the breaks really do to the pages.
import type { FullPage } from "@app/core/pagebreak";

/** Ends a paragraph. It can be seen, so a page that holds nothing else is not empty. */
export const PARAGRAPH_END = "¶";
/**
 * A picture: a row of its own, higher than a line. Here it is one character, so that a lost one is noticed; in a book it is
 * none, and shares the offset of the text behind it.
 */
export const PICTURE = "▣";
/** The height of a picture, in lines. */
export const PICTURE_HEIGHT = 3;

/** The size of a page. */
export interface MadeUpPageSize {
  readonly lettersInLine: number;
  /** In lines, and never less than a picture needs. */
  readonly height: number;
}

/** A page with what stands on it. */
export interface MadeUpPage extends FullPage {
  readonly text: string;
  /** Whether it ended because the next row did not fit, and not because of a break or the end of the text. */
  readonly isFull: boolean;
}

/** Returns the offset behind the row that begins at `start`. No row goes on over a break. */
function endOfRow(
  text: string,
  start: number,
  { lettersInLine, breaks }: { lettersInLine: number; breaks: readonly number[] },
): number {
  if (text[start] === PICTURE) return start + 1;
  const line = text.slice(start, start + lettersInLine);
  // `indexOf` gives -1 for a sign that is not in the line. Its end is then not behind `start`, and the filter drops it.
  const ends = [
    start + line.length,
    start + line.indexOf(PARAGRAPH_END) + 1,
    start + line.indexOf(PICTURE),
    ...breaks,
  ];
  return Math.min(...ends.filter((end) => end > start));
}

/**
 * Fills pages with a text. A new page begins at each break, and where the next row does not fit. A break where nothing
 * stands before it, or nothing behind it, makes an empty page.
 */
export function layOut(
  text: string,
  { lettersInLine, height }: MadeUpPageSize,
  breaks: readonly number[],
): readonly MadeUpPage[] {
  const pages: MadeUpPage[] = [];
  let rows: { start: number; bottom: number }[] = [];
  let pageStart = 0;
  const endPage = (next: number, isFull: boolean): void => {
    pages.push({ rows, height, next, isFull, text: text.slice(pageStart, next) });
    rows = [];
    pageStart = next;
  };
  for (let start = 0; start < text.length;) {
    const rowHeight = text[start] === PICTURE ? PICTURE_HEIGHT : 1;
    if (breaks.includes(start)) endPage(start, false);
    else if ((rows.at(-1)?.bottom ?? 0) + rowHeight > height) endPage(start, true);
    rows.push({ start, bottom: (rows.at(-1)?.bottom ?? 0) + rowHeight });
    start = endOfRow(text, start, { lettersInLine, breaks });
  }
  if (breaks.includes(text.length)) endPage(text.length, false);
  endPage(text.length, false);
  return pages;
}
