// The way between a text and the page: from an offset to the letter in the frame, and back. An offset counts in the text of
// the body in the frame, which is a piece of a chapter.

/** Returns the offset of the first letter at or behind `offset`, and the end of the text when only spaces follow. */
export function nextLetter(text: string, offset: number): number {
  const distance = text.slice(offset).search(/\S/);
  return distance === -1 ? text.length : offset + distance;
}

/** Returns the character at an offset, or nothing outside of the text. */
export function letterAt(body: Element, offset: number): Range | undefined {
  if (offset < 0) return undefined;
  const texts = body.ownerDocument.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  let left = offset;
  for (let node = texts.nextNode(); node !== null; node = texts.nextNode()) {
    const length = node.nodeValue?.length ?? 0;
    if (left < length) {
      const letter = body.ownerDocument.createRange();
      letter.setStart(node, left);
      letter.setEnd(node, left + 1);
      return letter;
    }
    left -= length;
  }
  return undefined;
}

/** Returns the letters from one offset to another, or nothing when the text has none there. */
export function rangeBetween(body: Element, start: number, end: number): Range | undefined {
  const [first, last] = [letterAt(body, start), letterAt(body, end - 1)];
  if (first === undefined || last === undefined) return undefined;
  first.setEnd(last.endContainer, last.endOffset);
  return first;
}

/** Returns how many characters stand before the beginning of a range. */
export function offsetOf(body: Element, { startContainer, startOffset }: Range): number {
  const before = body.ownerDocument.createRange();
  before.setStart(body, 0);
  before.setEnd(startContainer, startOffset);
  return before.toString().length;
}

/** Returns the boxes of a text that can be seen: a browser also gives empty ones, at the end of the line before. */
export function boxesOf(text: Range): readonly DOMRect[] {
  return [...text.getClientRects()].filter(({ width, height }) => width > 0 && height > 0);
}

/** Returns the first box of a text that can be seen. */
export function firstBox(text: Range): DOMRect | undefined {
  return boxesOf(text)[0];
}
