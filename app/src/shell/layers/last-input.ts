// What the reader acted with last: a finger or a mouse, or neither. Somebody without a pointer moves with keys, or through a
// screen reader, and for them things that pass or move by themselves have to wait: they cannot be quick, or do not see where to.

/** A press comes at most so long before its click. A click without one came from a key, or from a screen reader. */
const PRESS_BEFORE_MS = 1000;

let isWithoutPointer = false;
let pointerAt = Number.NEGATIVE_INFINITY;

/** Follows it from the first moment on: whoever asks must know it at once. */
function followInput(): void {
  if (typeof window === "undefined") return;
  const heard = { capture: true, passive: true };
  const withPointer = ({ timeStamp }: Event): void => {
    isWithoutPointer = false;
    pointerAt = timeStamp;
  };
  window.addEventListener("keydown", () => (isWithoutPointer = true), heard);
  window.addEventListener("pointerdown", withPointer, heard);
  window.addEventListener("pointerup", withPointer, heard);
  window.addEventListener(
    "click",
    ({ timeStamp }) => {
      if (timeStamp - pointerAt > PRESS_BEFORE_MS) isWithoutPointer = true;
    },
    heard,
  );
}
followInput();

/**
 * Says whether the reader acted last without a finger or a mouse: with a key, or through a screen reader, whose press is a
 * click with no pointer before it.
 *
 * @example
 * if (actsWithoutPointer() && note.contains(document.activeElement)) return; // nobody takes it from under them
 */
export function actsWithoutPointer(): boolean {
  return isWithoutPointer;
}
