// Selecting over the veil: where the frame hears nothing, as in Safari, the finger never meets the text (veil.ts). So the
// gestures are made here: hold a word and go on over others, or drag with the mouse, or click twice.
import type { Veil } from "./veil.ts";

interface Point {
  readonly x: number;
  readonly y: number;
}

/** A place between two letters. */
interface Caret {
  readonly node: Text;
  readonly offset: number;
}

/** How long a finger holds a word before it is selected: as long as on a phone. */
const HOLD_MS = 500;
/** How far a finger may tremble meanwhile, and how far a mouse goes before it selects, in CSS pixels. */
const STILL = 8;
/** What belongs to a word: letters, digits, accents, and what stands inside one. */
const IN_WORD = /[\p{L}\p{N}\p{M}\u00ad'’-]/u;

/**
 * Selects text in a frame by what the hand does on the veil over it.
 *
 * @param onSelected - Called when the hand has let go of a selection.
 */
export function selectThroughVeil(
  { element, toFrame }: Veil,
  frame: Document,
  onSelected: () => void,
): void {
  /** Where the hand came down, for as long as it stays. */
  let pressed: Point | undefined;
  /** What was selected first: it stays selected, whichever way the hand goes on. */
  let first: { readonly from: Caret; readonly to: Caret } | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Two quick taps of a finger turn two pages, and only two clicks of a mouse select a word. */
  let isMouse = false;

  const caretAt = ({ x, y }: Point): Caret | undefined => {
    const point = toFrame(x, y);
    return point && findCaret(frame, point);
  };
  const begin = (at: Point, isWord: boolean): void => {
    const caret = caretAt(at);
    if (caret === undefined) return;
    first = isWord ? wordAround(caret) : { from: caret, to: caret };
    if (isWord) select(frame, first.from, first.to);
  };
  const goOn = (at: Point): void => {
    const caret = caretAt(at);
    if (caret === undefined || first === undefined) return;
    if (compare(caret, first.from) < 0) select(frame, first.to, caret);
    else select(frame, first.from, compare(caret, first.to) > 0 ? caret : first.to);
  };

  element.addEventListener(
    "pointerdown",
    ({ clientX: x, clientY: y, button, pointerType, isPrimary }) => {
      clearTimeout(timer);
      first = undefined;
      isMouse = pointerType === "mouse";
      if (!isPrimary || button !== 0) return;
      pressed = { x, y };
      if (!isMouse) timer = setTimeout(begin, HOLD_MS, pressed, true);
    },
  );
  element.addEventListener("pointermove", ({ clientX: x, clientY: y }) => {
    if (pressed === undefined) return;
    if (first === undefined) {
      if (Math.hypot(x - pressed.x, y - pressed.y) <= STILL) return;
      clearTimeout(timer);
      if (!isMouse) return;
      begin(pressed, false);
    }
    goOn({ x, y });
  });
  const letGo = (): void => {
    clearTimeout(timer);
    pressed = undefined;
    if (first !== undefined) onSelected();
    first = undefined;
  };
  for (const type of ["pointerup", "pointercancel"]) element.addEventListener(type, letGo);
  element.addEventListener("dblclick", ({ clientX: x, clientY: y }) => {
    if (!isMouse) return;
    begin({ x, y }, true);
    letGo();
  });
  keepFinger(element, () => first !== undefined);
}

/** Keeps the finger while it selects, or the browser would take it for itself. */
function keepFinger(element: HTMLElement, isSelecting: () => boolean): void {
  element.addEventListener("touchmove", (event) => {
    if (isSelecting() && event.cancelable) event.preventDefault();
  });
}

/** Finds the letter at a point of the frame. Only Safari before 26 needs the second way. */
function findCaret(frame: Document, { x, y }: Point): Caret | undefined {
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

/** Returns both ends of the word in which a place lies. */
function wordAround({ node, offset }: Caret): { readonly from: Caret; readonly to: Caret } {
  const { data } = node;
  let [from, to] = [offset, offset];
  while (from > 0 && IN_WORD.test(data.charAt(from - 1))) from -= 1;
  while (to < data.length && IN_WORD.test(data.charAt(to))) to += 1;
  return { from: { node, offset: from }, to: { node, offset: to } };
}

function compare(one: Caret, other: Caret): number {
  const range = one.node.ownerDocument.createRange();
  range.setStart(other.node, other.offset);
  return range.comparePoint(one.node, one.offset);
}

function select(frame: Document, from: Caret, to: Caret): void {
  frame.getSelection()?.setBaseAndExtent(from.node, from.offset, to.node, to.offset);
}
