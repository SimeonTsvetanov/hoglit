// Which text begins on a page. The copied engine remembers the first text that it sees there, and after a new layout it shows
// the page on which that text begins.

/**
 * Returns the first word that begins on a page, when the text that is seen first hangs over from the page before: a line that
 * could not be broken, or a box that the book moved. A new layout would go back to where that text begins, and take the
 * reader's turn away.
 *
 * @param seen - The text that is seen on the page.
 * @param isHere - Tells whether a box begins on this page, or on a later one.
 * @returns Nothing when the text seen first begins on this page, as nearly always.
 */
export function findFirstOnPage(seen: Range, isHere: (box: DOMRect) => boolean): Range | undefined {
  // The browser can give an empty box at the end of the page before.
  const beginsHere = (range: Range): boolean => {
    const box = [...range.getClientRects()].find(({ width, height }) => width > 0 && height > 0);
    return box !== undefined && isHere(box);
  };
  if (beginsHere(seen)) return undefined;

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
      if (beginsHere(candidate)) return candidate;
    }
  }
  return undefined;
}

/** Returns the text at which a walk begins, which can already be one. */
function firstText(texts: TreeWalker): Node | null {
  return texts.currentNode.nodeType === Node.TEXT_NODE ? texts.currentNode : texts.nextNode();
}
