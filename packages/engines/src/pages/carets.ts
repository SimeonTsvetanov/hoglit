// Places between two letters of a frame, found from a point: what a hand needs to select words.

/** A point of the window or of the frame, in CSS pixels. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** A place between two letters. */
export interface Caret {
  readonly node: Text;
  readonly offset: number;
}

/** What belongs to a word: letters, digits, accents, and what stands inside one. */
const IN_WORD = /[\p{L}\p{N}\p{M}\u00ad'’-]/u;

/** Finds the letter at a point of the frame, if there is one. Only Safari before 26 needs the second way. */
export function findCaret(frame: Document, at: Point | undefined): Caret | undefined {
  if (at === undefined) return undefined;
  const { x, y } = at;
  const old = frame as unknown as {
    readonly caretPositionFromPoint?: Document["caretPositionFromPoint"];
    readonly caretRangeFromPoint?: (x: number, y: number) => Range | null;
  }; // because its type promises the one to every browser and warns of the other
  const position = old.caretPositionFromPoint?.call(frame, x, y);
  const range = position ? undefined : old.caretRangeFromPoint?.call(frame, x, y);
  const node = position?.offsetNode ?? range?.startContainer;
  if (node?.nodeType !== Node.TEXT_NODE) return undefined;
  return { node: node as Text, offset: position?.offset ?? range?.startOffset ?? 0 }; // because of its type
}

/** Both ends of a word. */
export interface Word {
  readonly from: Caret;
  readonly to: Caret;
}

/** Returns the word in which a place lies. Both ends are one place when it lies in none. */
export function wordAround({ node, offset }: Caret): Word {
  const { data } = node;
  let [from, to] = [offset, offset];
  while (from > 0 && IN_WORD.test(data.charAt(from - 1))) from -= 1;
  while (to < data.length && IN_WORD.test(data.charAt(to))) to += 1;
  return { from: { node, offset: from }, to: { node, offset: to } };
}

/** Says which of two places comes first: less than 0 for `one`, 0 when they are the same. */
export function compareCarets(one: Caret, other: Caret): number {
  const range = one.node.ownerDocument.createRange();
  range.setStart(other.node, other.offset);
  return range.comparePoint(one.node, one.offset);
}

/** Returns the letters between two places, whichever comes first. */
export function lettersBetween(one: Caret, other: Caret): Range {
  const [from, to] = compareCarets(one, other) > 0 ? [other, one] : [one, other];
  const range = one.node.ownerDocument.createRange();
  range.setStart(from.node, from.offset);
  range.setEnd(to.node, to.offset);
  return range;
}
