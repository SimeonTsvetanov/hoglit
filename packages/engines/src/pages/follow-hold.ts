// A finger that rests on a word, told from one that taps or swipes. A mouse and a second finger want something else.
import type { Point } from "./carets.ts";

/** How long a finger holds a word before it is selected: as long as on a phone. */
const HOLD_MS = 400;
/** How far it may tremble meanwhile, in CSS pixels. */
const STILL = 8;

/** What happens while a finger holds. */
export interface HoldListener {
  /** Gets the place that is held. Returns what hears where the finger goes on, or nothing when there is no word. */
  readonly onHold: (at: Point) => ((next: Point) => void) | undefined;
  /** It lets go of what it held, or it held nothing. */
  readonly onRest: () => void;
}

/**
 * Follows the fingers.
 *
 * @param target - What they touch: the frame, or the veil over it.
 */
export function followHold(
  target: Document | HTMLElement,
  frame: Document,
  { onHold, onRest }: HoldListener,
): void {
  let pressed: Point | undefined;
  let goOn: ((next: Point) => void) | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let isFinger = false;
  const hear = (type: string, listener: (event: PointerEvent) => void): void => {
    target.addEventListener(type, listener as (event: Event) => void); // because of its type
  };
  hear("pointerdown", ({ clientX: x, clientY: y, pointerType, isPrimary }) => {
    clearTimeout(timer);
    isFinger = pointerType !== "mouse"; // a pen too
    if (!isFinger || !isPrimary) return; // a second finger wants something else
    pressed = { x, y };
    timer = setTimeout(() => {
      goOn = pressed && onHold(pressed);
      if (goOn === undefined) onRest(); // it held no word, and yet it was no tap
    }, HOLD_MS);
  });
  hear("pointermove", ({ clientX: x, clientY: y, isPrimary }) => {
    if (pressed === undefined || !isPrimary) return;
    const isStill = Math.hypot(x - pressed.x, y - pressed.y) <= STILL;
    if (isStill) return;
    clearTimeout(timer);
    goOn?.({ x, y });
  });
  const letGo = (): void => {
    clearTimeout(timer);
    pressed = undefined;
    if (goOn === undefined) return;
    goOn = undefined;
    onRest();
  };
  hear("pointerup", letGo);
  hear("pointercancel", letGo);
  const refuse = (event: Event): void => {
    if (goOn !== undefined && event.cancelable) event.preventDefault();
  };
  // Not passive: while it selects, the finger must do nothing else, and no menu of the browser may come.
  target.addEventListener("touchmove", refuse, { passive: false });
  target.addEventListener("contextmenu", refuse);
  frame.addEventListener("selectstart", (event) => {
    if (isFinger) event.preventDefault(); // or the browser would select the word too, with its own menu
  });
}
