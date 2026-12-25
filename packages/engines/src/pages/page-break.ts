// The break of ours before a letter: the browser then begins a page with it (`breakToStartHere` of core.pagebreak says
// before which one). How it looks to the browser stands in page-styles.ts; here is where it goes in the text.
import { canBeSeen } from "./find-borders.ts";
import { isInsideALine } from "./paragraphs.ts";
import { BEGINS_PAGE, PAGE_BREAK } from "./page-styles.ts";

/**
 * Sets a break before a letter.
 *
 * @param letter - A letter in the frame, not the first one in its body.
 * @param leavesColumnEmpty - Whether the next column stays empty and the letter begins the one behind it. So it comes to
 * stand on the first of two pages side by side.
 * @returns A function that takes the break out again, and leaves the text as it was.
 */
export function breakBefore(letter: Range, leavesColumnEmpty: boolean): () => void {
  const text = letter.startContainer as Text; // because a letter stands in one
  const { startOffset } = letter;
  if (/\S/.test(text.data.slice(0, startOffset))) {
    return breakInside(text, startOffset, leavesColumnEmpty);
  }
  const first = outermostBeginningWith(text);
  if (leavesColumnEmpty || !isBlock(first)) return insertBreak(first, leavesColumnEmpty);
  // No new element here: the styles of a book speak of neighbours, and `p + p` would not hold for this paragraph any more.
  first.setAttribute(BEGINS_PAGE, "");
  return () => {
    first.removeAttribute(BEGINS_PAGE);
  };
}

/** Tells whether an element makes a box of its own between the lines. Only before such a one can its style set a break. */
function isBlock(node: Text | Element): node is Element {
  if (node.nodeType !== Node.ELEMENT_NODE) return false;
  const element = node as Element; // because of its type; the frame has classes of its own, so `instanceof` would say no
  if (isInsideALine(element)) return false;
  // The name alone does not say it: a book can put its paragraphs into one line, or take their boxes away.
  const { display = "" } = element.ownerDocument.defaultView?.getComputedStyle(element) ?? {};
  return !/^(?:inline|contents)/.test(display);
}

/**
 * Cuts a text in two and sets the break between them. `normalize` joins them again, and not a copy of the letters: it alone takes
 * the ranges along that lie in the second part, on which the marks and the selection of the reader stand.
 */
function breakInside(text: Text, offset: number, leavesColumnEmpty: boolean): () => void {
  const tail = text.splitText(offset);
  const takeOut = insertBreak(tail, leavesColumnEmpty);
  return () => {
    takeOut();
    tail.parentNode?.normalize();
  };
}

function insertBreak(before: Text | Element, leavesColumnEmpty: boolean): () => void {
  // Never more than two. In running text each one adds a column at most; in a table it can be more.
  const breaks = Array.from({ length: leavesColumnEmpty ? 2 : 1 }, () =>
    before.ownerDocument.createElement(PAGE_BREAK),
  );
  before.before(...breaks);
  return () => {
    for (const one of breaks) one.remove();
  };
}

/** Returns the largest part of the body in which nothing that can be seen stands before this text. */
function outermostBeginningWith(text: Text): Text | Element {
  let first: Text | Element = text;
  for (let around = text.parentElement; around !== null; around = around.parentElement) {
    if (around.localName === "body" || hasSomethingBefore(first)) break;
    first = around;
  }
  return first;
}

function hasSomethingBefore(node: Text | Element): boolean {
  for (let one: ChildNode | null = node.previousSibling; one !== null; one = one.previousSibling) {
    if (one.nodeType !== Node.COMMENT_NODE && canBeSeen(one)) return true;
  }
  return false;
}
