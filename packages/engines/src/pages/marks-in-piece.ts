// The way between marks and the piece that is shown: a mark names places in the chapter of the file, and here they become
// letters in the frame.
import type { PageMark, SelectedText } from "@app/core/contracts";
import { findPlace } from "@app/core/locator";
import { countedText } from "@app/core/text";
import { createMarkPainter, type DrawnMark, type MarkPainter } from "../marks/index.ts";
import { textOf, writePlace } from "./book-places.ts";
import { boxesOf, nextLetter, offsetOf, rangeBetween } from "./frame-text.ts";
import type { PageAt } from "./moved-by-book.ts";
import type { PieceInBook } from "./near-chapters.ts";

/** The marks on the pages. */
export interface PieceMarks {
  /** Takes the marks of the whole book, in the place of those before. */
  readonly set: (marks: readonly PageMark[]) => void;
  /** Draws those of a piece that has just come into the frame. */
  readonly enter: (at: PieceInBook, frame: Document) => void;
  /** Returns the ids of the marks that can be seen on a page, in the order of the text. */
  readonly seenOn: (page: number, pageAt: PageAt) => readonly string[];
  /** Returns the id of the mark with a tone at a point of the frame. */
  readonly findAt: MarkPainter["findAt"];
}

/** Keeps the marks of a book. */
export function createPieceMarks(): PieceMarks {
  let marks: readonly PageMark[] = [];
  let shown: { readonly at: PieceInBook; readonly frame: Document } | undefined;
  let painter: MarkPainter | undefined;
  let drawn: readonly DrawnMark[] = [];
  const draw = (): void => {
    if (shown === undefined || painter === undefined) return;
    drawn = findInPiece(marks, shown.at, shown.frame.body);
    painter.draw(drawn);
  };
  return {
    set: (next) => {
      marks = next;
      draw();
    },
    enter: (at, frame) => {
      painter ??= createMarkPainter(frame);
      shown = { at, frame };
      draw();
    },
    seenOn: (page, pageAt) =>
      drawn.filter(({ range }) => isOnPage(range, page, pageAt)).map(({ id }) => id),
    findAt: (x, y) => painter?.findAt(x, y),
  };
}

/** Finds the letters of each mark that lies in a piece, also only partly, in the order of the text. */
function findInPiece(
  marks: readonly PageMark[],
  { chapter, pieces, piece }: PieceInBook,
  body: Element,
): readonly DrawnMark[] {
  const here = marks.filter(({ from }) => from.chapter === chapter);
  if (here.length === 0) return [];
  const text = textOf(pieces);
  const start = textOf(pieces.slice(0, piece)).length;
  const length = pieces[piece]?.text.length ?? 0;
  return here
    .flatMap((mark) => {
      const [from, to] = [findPlace(text, mark.from), findPlace(text, mark.to)];
      if (from.words === "gone" || to.words === "gone") return [];
      const first = Math.max(0, nextLetter(text, from.offset) - start);
      // A bookmark lies on one letter, or it would have no box and be on no page.
      const last = Math.min(length, Math.max(to.offset - start, first + 1));
      return first < last && last > 0 ? [{ ...mark, first, last }] : [];
    })
    .sort((one, other) => one.first - other.first)
    .flatMap(({ id, tone, isOnlySeen, first, last }) => {
      const range = rangeBetween(body, first, last);
      return range === undefined ? [] : [{ id, tone, isOnlySeen, range }];
    });
}

function isOnPage(range: Range, page: number, pageAt: PageAt): boolean {
  const boxes = boxesOf(range);
  const [first, last] = [boxes[0], boxes.at(-1)];
  return first !== undefined && last !== undefined && pageAt(first) <= page && pageAt(last) >= page;
}

/**
 * Writes down what is selected in a piece, without the spaces at its ends.
 *
 * @param host - The element of the pages.
 * @returns Nothing when it holds no letter, as when only a picture is selected.
 */
export function describeSelection(
  at: PieceInBook,
  selected: Range,
  host: HTMLElement,
): SelectedText | undefined {
  const { body } = selected.startContainer.ownerDocument ?? document;
  const text = at.pieces[at.piece]?.text ?? "";
  const from = nextLetter(text, offsetOf(body, selected));
  const end = selected.cloneRange();
  end.collapse(false);
  const to = text.slice(0, offsetOf(body, end)).trimEnd().length;
  if (from >= to) return undefined;
  const words = countedText(text.slice(from, to)).replace(/\s+/g, " ");
  const { top, height } = selected.getBoundingClientRect();
  // The frame counts from its own top, and on a roll that can lie far above the window.
  const frame = body.ownerDocument.defaultView?.frameElement?.getBoundingClientRect();
  const window = host.getBoundingClientRect();
  const middle = (frame?.top ?? 0) + top + height / 2 - window.top;
  const down = Math.min(1, Math.max(0, middle / window.height));
  return { words, from: writePlace(at, from), to: writePlace(at, to), down };
}
