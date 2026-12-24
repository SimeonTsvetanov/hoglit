// Which letters do not stand where their text is read. page-letters.ts and first-on-page.ts ask it, because such a letter says
// nothing about the page of its paragraph: the numbers of a printed edition can all lie at the end of the chapter.
import { firstBox } from "./frame-text.ts";
import { blockAround } from "./paragraphs.ts";

/** Returns the number of the page on which a box begins. */
export type PageAt = (box: DOMRect) => number;

/**
 * Tells whether the book has taken a text out of its lines: placed by itself, or moved out of its paragraph to the side, as a
 * hanging indent, a number in the margin or a float can be. A drop cap stays in its paragraph, and is not moved.
 *
 * @param text - A text in the frame. One without a box is not moved: it is not drawn.
 */
export function isMovedByBook(text: Range, pageAt: PageAt): boolean {
  const own = firstBox(text);
  const { startContainer: start } = text;
  const body = start.ownerDocument?.body;
  if (own === undefined || body === undefined) return false;
  // The copied engine names a text that is seen as a whole by its element.
  const around = start.nodeType === Node.ELEMENT_NODE ? (start as Element) : start.parentElement;
  if (isPlacedByItself(around)) return true;
  // One box for each column that the paragraph reaches. One without any (`display: contents`) tells nothing.
  const boxes = [...blockAround(start, body).getClientRects()];
  // In a text from top to bottom only the page tells it: there a first word hangs out above its paragraph.
  const isBeside = (box: DOMRect): boolean =>
    pageAt(box) !== pageAt(own) || own.right <= box.left || own.left >= box.right;
  return boxes.length > 0 && boxes.every(isBeside);
}

/** Tells whether an element, or one around it, stands in no line and between no blocks. */
function isPlacedByItself(element: Element | null): boolean {
  for (let around = element; around !== null; around = around.parentElement) {
    const { position = "" } = around.ownerDocument.defaultView?.getComputedStyle(around) ?? {};
    if (/^(?:absolute|fixed)$/.test(position)) return true;
  }
  return false;
}
