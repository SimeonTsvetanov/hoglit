// The place of the reader in the piece that is shown: which letter it is, and how a page begins with it after every new
// layout (docs/adr/002-how-a-page-of-a-book-is-shown.md, point 5). Only the reader moves it: a layout never does, so twenty
// new sizes in a row lead to the same letter as one.
import { breakToStartHere } from "@app/core/pagebreak";
import { choosePlace, findSeenLetter } from "./choose-place.ts";
import { firstBox, letterAt, nextLetter, offsetOf } from "./frame-text.ts";
import type { PageAt } from "./moved-by-book.ts";
import { breakBefore } from "./page-break.ts";
import { createPageLetters, type PageLetters } from "./page-letters.ts";
import type { ReadyPiece } from "./prepare-chapter.ts";

/** The place in the piece that is shown. */
export interface KeptPlace {
  /** The letter of the place: its offset in the text of the piece. */
  readonly letter: () => number;
  /** Begins anew in a piece that has come into the frame. Without a `letter` the place is not known before `follow`. */
  readonly enter: (piece: ReadyPiece, body: Element, letter: number | undefined) => void;
  /** Takes over what a page shows after a turn. `seen` is the text on it, and `page` its number. */
  readonly follow: (seen: Range, page: number) => void;
  /**
   * Sets the break for the next layout.
   *
   * @returns The letter to show, or nothing when the page has none: then it holds only a picture, or is not known yet.
   */
  readonly beforeLayout: () => Range | undefined;
  /**
   * Looks at the layout that was just made, once. When the break has not done its work, it chooses the next way and returns
   * true: lay out again. Never more than twice in a row.
   */
  readonly refuseLayout: () => boolean;
}

/**
 * How the page is made to begin with the letter. Each layout that fails leads to the next one of them, and never back:
 *
 * - `"break"`: a break before it.
 * - `"empty column"`: the letter came to stand on the second of two pages, so one column before it stays empty.
 * - `"no break"`: the break pushed it out of sight, as in the cell of a table in Firefox. The page then only holds it.
 */
type Way = "break" | "empty column" | "no break";

/** What is known of the pages of now. */
interface Pages {
  /** How wide one is. */
  readonly width: () => number;
  readonly pageAt: PageAt;
}

/** Keeps the place in the frame that is cut into these pages. */
export function createKeptPlace({ width, pageAt }: Pages): KeptPlace {
  let shown: ShownPiece | undefined;
  let letter = 0;
  /** Whether the page has a letter at all, and it is known. */
  let isOnPage = false;
  let way: Way = "break";
  let takeOutBreak: (() => void) | undefined;
  let layout: "looked at" | "not looked at" | "refused" = "looked at";

  const setBreak = ({ piece: { text }, body }: ShownPiece): void => {
    if (layout !== "refused") way = "break";
    if (way === "no break") return;
    const seenText = { start: nextLetter(text, 0), end: text.trimEnd().length };
    const start = breakToStartHere(seenText, letter);
    const first = start === undefined ? undefined : letterAt(body, start);
    if (first !== undefined) takeOutBreak = breakBefore(first, way === "empty column");
  };

  return {
    letter: () => letter,
    enter: (piece, body, start) => {
      shown = { piece, body, letters: createPageLetters(body, piece.text, pageAt) };
      takeOutBreak = undefined; // it went with the piece before
      isOnPage = start !== undefined;
      letter = start ?? 0;
    },
    follow: (seen, page) => {
      if (shown === undefined) return;
      const { piece, body, letters } = shown;
      const from = offsetOf(body, seen);
      const first = findSeenLetter(piece.text, from, letters.pageOf);
      // No text begins on this page, as when only numbers lie there that the book has moved: the place stays where it was.
      if (first !== undefined && first.page < page) return;
      isOnPage = first?.page === page;
      letter =
        first !== undefined && isOnPage
          ? choosePlace(piece, { ...letters, first })
          : nextLetter(piece.text, from);
      // Only what the book has moved stands before its first text, such as the number of the chapter. A break there would take
      // away the room that this text leaves for it, so the piece is kept from its beginning.
      if (letter === findSeenLetter(piece.text, 0, letters.pageOfUnmoved)?.offset) {
        letter = findSeenLetter(piece.text, 0, letters.pageOf)?.offset ?? letter;
      }
    },
    beforeLayout: () => {
      takeOutBreak?.();
      takeOutBreak = undefined;
      if (shown === undefined || !isOnPage) return undefined;
      setBreak(shown);
      layout = "not looked at";
      return shown.letters.find(letter);
    },
    refuseLayout: () => {
      if (shown === undefined || layout !== "not looked at") return false;
      const place = takeOutBreak === undefined ? undefined : shown.letters.find(letter);
      const box = place && firstBox(place);
      const next =
        box === undefined ? way : judgeLayout({ way, box, body: shown.body, pageWidth: width() });
      layout = next === way ? "looked at" : "refused";
      way = next;
      return layout === "refused";
    },
  };
}

/** The piece in the frame, and the body in which it stands there. */
interface ShownPiece {
  readonly piece: ReadyPiece;
  readonly body: Element;
  readonly letters: PageLetters;
}

/** What is known of the letter after a layout. */
interface LaidOutLetter {
  readonly way: Way;
  readonly box: DOMRect;
  readonly body: Element;
  readonly pageWidth: number;
}

/** Returns the way that the next layout should try, or the same one when the letter stands where it should. */
function judgeLayout({ way, box, body, pageWidth }: LaidOutLetter): Way {
  const { documentElement: frame } = body.ownerDocument;
  if (box.top >= frame.clientHeight) return "no break";
  const hasTwoColumns = 2 * parseFloat(getComputedStyle(frame).columnWidth) <= pageWidth;
  const isOnTheRight = box.left - Math.floor(box.left / pageWidth) * pageWidth >= pageWidth / 2;
  const isSecond = isOnTheRight === (getComputedStyle(body).direction === "ltr");
  return way === "break" && hasTwoColumns && isSecond ? "empty column" : way;
}
