// Cuts a long chapter into pieces, because a browser lays out all of a chapter to show one page of it, and a long one takes
// it too long (docs/adr/002-how-a-page-of-a-book-is-shown.md). Each piece is laid out like a chapter of its own, so it ends
// with a page that is not full.
import type { CleanChapter, StyledElement } from "./cleaning/clean-chapter.ts";
import { canBeSeen, findBorders } from "./find-borders.ts";

/** For the block with which a piece begins: at the top of a page a browser leaves out the space above a block. */
const NO_SPACE_ABOVE = "margin-top: 0 !important";
/** For the elements in which a piece goes on: also the space inside their top was there before the cut. */
const GOES_ON = `${NO_SPACE_ABOVE}; padding-top: 0 !important`;

/**
 * Cuts a chapter into pieces of about 15,000 characters, or returns it whole when it is not longer.
 *
 * It cuts between two blocks: never inside a paragraph or a table, not right after a heading, and in a list only when the
 * list alone is longer than a piece. So a piece can be longer than the others. The texts of the pieces, one after another, are
 * the text of the chapter, letter by letter.
 *
 * A chapter in which the styles count something also stays whole: each piece would count from the beginning again.
 *
 * @param chapter - It is used up: its elements move into the pieces.
 */
export function cutChapter(chapter: CleanChapter): readonly CleanChapter[] {
  if (isCounting(chapter)) return [chapter];
  const { body } = chapter;
  const ownStyles = new Map(chapter.ownStyles);
  // From the last to the first, so that each element moves only once.
  const later = findBorders(body)
    .toReversed()
    .map((block) => takeFrom(block, body, ownStyles));
  return [body, ...later.toReversed()].map((piece) => ({ ...chapter, body: piece, ownStyles }));
}

/** Tells whether numbers in the text are made by its styles, such as those of headings or examples. */
function isCounting({ styles, ownStyles }: CleanChapter): boolean {
  return [...styles, ...ownStyles.values()].some((style) => style.includes("counter-increment"));
}

/**
 * Moves a block and all that follows it into a new body, with copies of the elements in which it stood: the styles of the book
 * speak of them.
 */
function takeFrom(
  block: Element,
  body: HTMLElement,
  ownStyles: Map<StyledElement, string>,
): HTMLElement {
  const first = outermostBeginningWith(block, body);
  if (first instanceof HTMLLIElement) keepNumber(first);
  const neighbours = listNeighbours(first);
  const originals = listAround(first, body);
  const rest = body.ownerDocument.createRange();
  rest.setStartBefore(first);
  rest.setEnd(body, body.childNodes.length);
  const piece = body.cloneNode() as HTMLElement; // because a copy of an element is one of the same kind
  piece.append(rest.extractContents());

  for (const [index, copy] of listAround(first, piece).entries()) {
    addStyle(ownStyles, { to: copy, asOn: originals[index], more: GOES_ON });
  }
  addStyle(ownStyles, { to: first, asOn: first, more: NO_SPACE_ABOVE });
  first.before(...neighbours.map((neighbour) => makeStandIn(neighbour, ownStyles)));
  return piece;
}

/** Gives an element the style that the book wrote on `asOn`, itself or the one it is a copy of, and more. */
function addStyle(
  ownStyles: Map<StyledElement, string>,
  { to, asOn, more }: { to: StyledElement; asOn: StyledElement | undefined; more: string },
): void {
  const own = asOn === undefined ? undefined : ownStyles.get(asOn);
  ownStyles.set(to, own === undefined ? more : `${own}; ${more}`);
}

/** Returns the largest element that begins with this block. A cut inside it would leave its empty shell behind. */
function outermostBeginningWith(block: Element, body: Element): StyledElement {
  let first = block as StyledElement; // because blocks are HTML
  for (let around = block.parentElement; around !== null; around = around.parentElement) {
    if (around === body || isAnythingBefore(first)) break;
    first = around;
  }
  return first;
}

/** Tells whether there is something to see before an element, in the one in which it stands. */
function isAnythingBefore(element: Element): boolean {
  for (let one = element.previousSibling; one !== null; one = one.previousSibling) {
    if (canBeSeen(one)) return true;
  }
  return false;
}

/** Returns the elements in which this one stands, from the inside out, with the body as the last. */
function listAround(element: Element, body: HTMLElement): readonly HTMLElement[] {
  const around: HTMLElement[] = [];
  for (let one = element.parentElement; one !== null; one = one.parentElement) {
    around.push(one);
    if (one === body) break;
  }
  return around;
}

/** Writes its number on an item of a list, or the copy of the list would count from the beginning again. */
function keepNumber(item: HTMLLIElement): void {
  const list = item.parentElement;
  if (!(list instanceof HTMLOListElement)) return;
  const items = [...list.children].filter((child) => child instanceof HTMLLIElement);
  // A list that counts down begins with the number of its items, and will have fewer.
  if (list.reversed && !list.hasAttribute("start")) list.start = items.length;
  let number = list.start;
  for (const one of items) {
    if (one.hasAttribute("value")) number = one.value;
    if (one === item) break;
    number += list.reversed ? -1 : 1;
  }
  item.value = number;
}

/**
 * Lists the elements before the cut of which the styles of the book often speak: `p + p` has an indent, `p:first-child` a
 * large first letter, and `p:first-of-type` too, also when a line or a picture stands between the two paragraphs.
 */
function listNeighbours(first: Element): readonly Element[] {
  const before = first.previousElementSibling;
  if (before === null) return [];
  let sameKind: Element | null = before;
  while (sameKind !== null && sameKind.localName !== first.localName) {
    sameKind = sameKind.previousElementSibling;
  }
  return sameKind === null || sameKind === before ? [before] : [sameKind, before];
}

/**
 * Makes an empty copy of an element before the cut, which is never drawn. So the first paragraph of a piece keeps the look
 * that it has.
 */
function makeStandIn(before: Element, ownStyles: Map<StyledElement, string>): Element {
  const standIn = before.cloneNode() as StyledElement; // because what stands in a chapter is HTML, a drawing or a formula
  for (const name of ["id", "data-picture"]) standIn.removeAttribute(name);
  ownStyles.set(standIn, "display: none !important");
  return standIn;
}
