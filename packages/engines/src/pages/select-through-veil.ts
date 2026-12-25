// Selecting with the mouse over the veil: where the frame hears nothing, as in Safari, the mouse never meets the text (veil.ts).
// So its gestures are made here: drag over words, or click twice. What a finger does is the same everywhere: held-words.ts.
import { type Caret, compareCarets, findCaret, type Point, wordAround } from "./carets.ts";
import type { Veil } from "./veil.ts";

/** How far a mouse goes before it selects, in CSS pixels. */
const STILL = 8;

/**
 * Selects text in a frame by what the mouse does on the veil over it.
 *
 * @param onSelected - Called when it has let go of a selection.
 */
export function selectThroughVeil(
  { element, toFrame }: Veil,
  frame: Document,
  onSelected: () => void,
): void {
  /** Where the mouse was pressed, for as long as it is. */
  let pressed: Point | undefined;
  /** Where the selection begins, once there is one. */
  let first: Caret | undefined;
  /** Two quick taps of a finger turn two pages, and only two clicks of a mouse select a word. */
  let isMouse = false;
  const caretAt = ({ x, y }: Point): Caret | undefined => findCaret(frame, toFrame(x, y));
  const letGo = (): void => {
    pressed = undefined;
    if (first !== undefined) onSelected();
    first = undefined;
  };
  element.addEventListener("pointerdown", ({ clientX: x, clientY: y, button, pointerType }) => {
    first = undefined;
    isMouse = pointerType === "mouse";
    if (isMouse && button === 0) pressed = { x, y };
  });
  element.addEventListener("pointermove", ({ clientX: x, clientY: y }) => {
    if (pressed === undefined) return;
    if (first === undefined && Math.hypot(x - pressed.x, y - pressed.y) <= STILL) return;
    first ??= caretAt(pressed);
    const caret = caretAt({ x, y });
    if (first && caret) select(frame, first, caret);
  });
  for (const type of ["pointerup", "pointercancel"]) element.addEventListener(type, letGo);
  element.addEventListener("dblclick", ({ clientX: x, clientY: y }) => {
    const caret = isMouse ? caretAt({ x, y }) : undefined;
    if (caret === undefined) return;
    const { from, to } = wordAround(caret);
    select(frame, from, to);
    onSelected();
  });
}

function select(frame: Document, from: Caret, to: Caret): void {
  if (compareCarets(from, to) === 0) return;
  frame.getSelection()?.setBaseAndExtent(from.node, from.offset, to.node, to.offset);
}
