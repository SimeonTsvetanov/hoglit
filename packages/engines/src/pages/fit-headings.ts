// Keeps the words of a heading whole. A book sets its title for a sheet of paper: on a phone, or with the large letters of a
// reader, one long word would be divided anywhere, without a hyphen. First the space between its letters goes, then the whole
// heading gets smaller, until its longest word has room.
import type { StyledElement } from "./cleaning/clean-chapter.ts";
import type { Remedy } from "./remedy.ts";

const HEADINGS = "h1, h2, h3, h4, h5, h6";
/** On a page with so little text, such as a title page, everything in large letters counts as a heading. */
const TITLE_PAGE_LETTERS = 1500;
/** What is so much larger than the text around it is a title, whatever the book calls it. */
const LARGE = 1.3;
/** A word, with the hyphen after which the browser may begin a new line. */
const WORDS = /[^\s\-‐–—/]+[-‐–—/]?/g;

/** Finds the headings that have a word wider than their page, and says how each gets it whole. */
export function findHeadings(body: HTMLElement, view: Window): readonly Remedy[] {
  const usualSize = sizeOf(view.getComputedStyle(body.ownerDocument.documentElement));
  return listTitles(body, view, usualSize).flatMap((element) => {
    const { paddingLeft, paddingRight, letterSpacing, fontSize } = view.getComputedStyle(element);
    const [box] = element.getClientRects();
    if (box === undefined) return [];
    const room = box.width - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight);
    const spacing = Number.parseFloat(letterSpacing) || 0; // the word "normal" has no number
    const words = measureWords(element);
    if (room <= 0 || words.every(({ width }) => width <= room)) return [];
    const widest = Math.max(...words.map(({ width, letters }) => width - spacing * letters));
    // Never smaller than the text of the book: a word that does not fit then is divided after all.
    const least = Math.min(1, usualSize / Number.parseFloat(fontSize));
    // A hair less than what just fits, because the browser rounds.
    const share = Math.max(least, Math.min(1, (0.985 * room) / widest));
    return [
      ...(spacing > 0 ? [{ element, property: "letter-spacing", value: "0" } as const] : []),
      ...(share < 1 ? [{ element, property: "zoom", value: share.toFixed(3) } as const] : []),
    ];
  });
}

const sizeOf = ({ fontSize }: CSSStyleDeclaration): number => Number.parseFloat(fontSize);

/** Lists the titles of a page. None in a table: there the columns decide how wide a word can be, and fit-boxes.ts sees to it. */
function listTitles(body: HTMLElement, view: Window, usualSize: number): readonly StyledElement[] {
  const isTitlePage = body.textContent.length < TITLE_PAGE_LETTERS;
  const found = [
    ...body.querySelectorAll<StyledElement>(isTitlePage ? `${HEADINGS}, p, div` : HEADINGS),
  ];
  return found.filter((element) => {
    if (element.closest("table") !== null || element.querySelector("p, div, table, img, svg")) {
      return false;
    }
    return element.matches(HEADINGS) || sizeOf(view.getComputedStyle(element)) > LARGE * usualSize;
  });
}

/** How wide a word is in one line, also when it is divided now. */
interface MeasuredWord {
  readonly width: number;
  readonly letters: number;
}

function measureWords(element: Element): readonly MeasuredWord[] {
  const { ownerDocument: page } = element;
  const range = page.createRange();
  const walker = page.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const words: MeasuredWord[] = [];
  while (walker.nextNode() !== null) {
    const text = walker.currentNode as Text; // because it shows nothing else
    for (const { index, 0: word } of text.data.matchAll(WORDS)) {
      range.setStart(text, index);
      range.setEnd(text, index + word.length);
      const width = [...range.getClientRects()].reduce((sum, rect) => sum + rect.width, 0);
      words.push({ width, letters: word.length });
    }
  }
  return words;
}
