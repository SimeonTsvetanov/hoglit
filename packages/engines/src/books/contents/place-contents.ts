// From the lines of the contents to entries that lead to a letter of the text, each with its page in the printed book.
import type { ContentsEntry, TextPoint } from "@app/core/contracts";

/** One line of a list as the file writes it: a title, or the number of a printed page. */
export interface ContentsLine<Address> {
  readonly title: string;
  /** How deep it is nested, from 0. */
  readonly depth: number;
  /** Missing when the line leads nowhere, such as the name of a part above its chapters, or out of the book. */
  readonly address: Address | undefined;
}

/** The two lists of a book. Each is empty when the file has none. */
export interface BookLists<Address> {
  readonly contents: readonly ContentsLine<Address>[];
  readonly printedPages: readonly ContentsLine<Address>[];
}

/** Finds the letter at an address, or `undefined` when it leads nowhere. */
type FindPoint<Address> = (address: Address) => TextPoint | undefined;

/** How the two lists of a book find their letters. */
export interface PointFinders<Address> {
  /** For a line of the contents. It leads to the beginning of the chapter when its element is not there. */
  readonly findPoint: FindPoint<Address>;
  /**
   * For a printed page. It finds nothing when its mark is not there: nobody can tell where that page begins, and at the
   * beginning of the chapter it would give its number to every entry before the next mark.
   */
  readonly findMark: FindPoint<Address>;
}

/**
 * Finds where each line begins. A line that leads nowhere takes the point of the first line under it, as the name of a part
 * takes that of its first chapter; when there is none, it is left out.
 */
export function placeContents<Address>(
  { contents, printedPages }: BookLists<Address>,
  { findPoint, findMark }: PointFinders<Address>,
): readonly ContentsEntry[] {
  const printedPageAt = createPrintedPageFinder(printedPages, findMark);
  const entries: ContentsEntry[] = [];
  // From the end, so that the lines under a line are placed before it.
  for (const { title, depth, address } of contents.toReversed()) {
    const next = entries.at(-1);
    const point =
      (address === undefined ? undefined : findPoint(address)) ??
      (next !== undefined && next.depth > depth ? next : undefined);
    if (point === undefined) continue;
    const { chapter, charactersBefore } = point;
    entries.push({ title, depth, chapter, charactersBefore, printedPage: printedPageAt(point) });
  }
  return entries.toReversed();
}

/** Creates what says on which printed page a letter stands: on the last one that begins at it or before it. */
function createPrintedPageFinder<Address>(
  pages: BookLists<Address>["printedPages"],
  findMark: FindPoint<Address>,
): (point: TextPoint) => string | undefined {
  const begins = pages
    .flatMap(({ title, address }) => {
      const point = address === undefined ? undefined : findMark(address);
      return point === undefined || title === "" ? [] : [{ title, point }];
    })
    .sort((one, other) => compare(one.point, other.point));
  return (point) => {
    // Halving, and not one after another: a dictionary has thousands of entries and of pages.
    let low = 0;
    let high = begins.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      const page = begins[middle];
      if (page !== undefined && compare(page.point, point) <= 0) low = middle + 1;
      else high = middle;
    }
    return begins[low - 1]?.title;
  };
}

function compare(one: TextPoint, other: TextPoint): number {
  return one.chapter - other.chapter || one.charactersBefore - other.charactersBefore;
}
