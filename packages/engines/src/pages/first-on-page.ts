// Which text begins on a page. The copied engine remembers the first text that it sees there, and after a new layout it shows
// the page on which that text begins.
import { firstBox } from "./frame-text.ts";
import { isMovedByBook, type PageAt } from "./moved-by-book.ts";

/**
 * Returns the first word that begins on a page, when the text that is seen first hangs over from the page before: a line that
 * could not be broken, or a box that the book moved. A new layout would go back to where that text begins, and take the
 * reader's turn away. A letter that the book has moved does not count as the beginning of anything (moved-by-book.ts).
 *
 * @param seen - The text that is seen on the page.
 * @param page - The number of the page.
 * @returns Nothing when the text seen first begins on this page, as nearly always. The picture when the page has no text.
 */
export function findFirstOnPage(seen: Range, page: number, pageAt: PageAt): Range | undefined {
  // Or on a later one, when the text before it fills this page.
  const beginsHere = (box: DOMRect | undefined): boolean =>
    box !== undefined && pageAt(box) >= page;
  const box = firstBox(seen);
  if (beginsHere(box) && !isMovedByBook(seen, pageAt)) return undefined;
  if (box === undefined) {
    const picture = withPicture(seen);
    if (beginsHere(picture.getClientRects()[0])) return picture; // of any size: it can still be on its way
  }

  const { startContainer, commonAncestorContainer: around } = seen;
  const candidate = seen.cloneRange();
  const texts = candidate.startContainer.ownerDocument?.createTreeWalker(
    around,
    NodeFilter.SHOW_TEXT,
  );
  if (texts === undefined) return undefined;
  texts.currentNode = startContainer;
  for (let node = firstText(texts); node !== null; node = texts.nextNode()) {
    for (const { index, 0: word } of (node.nodeValue ?? "").matchAll(/\S+/g)) {
      candidate.setStart(node, index);
      candidate.setEnd(node, index + word.length);
      if (beginsHere(firstBox(candidate)) && !isMovedByBook(candidate, pageAt)) return candidate;
    }
  }
  return undefined;
}

/**
 * Returns what is seen with all of the element at its end. The copied engine names an element by the point in front of what it
 * holds. On a page with only a picture nothing else is seen, and that has no box, so the page would not be found again.
 */
function withPicture(seen: Range): Range {
  const whole = seen.cloneRange();
  if (whole.endContainer.nodeType === Node.ELEMENT_NODE) whole.setEndAfter(whole.endContainer);
  return whole;
}

/** Returns the text at which a walk begins, which can already be one. */
function firstText(texts: TreeWalker): Node | null {
  return texts.currentNode.nodeType === Node.TEXT_NODE ? texts.currentNode : texts.nextNode();
}
