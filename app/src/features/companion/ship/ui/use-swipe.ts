// A finger that wipes to the side goes to the next cabin.
import type { PointerEvent } from "react";
import { useRef } from "react";

/** So far a finger has to go, in pixels, and so much more to the side than up or down. */
const LEAST = 56;
const FLATNESS = 1.6;

interface Swipe {
  readonly onPointerDown: (event: PointerEvent) => void;
  readonly onPointerUp: (event: PointerEvent) => void;
  readonly onPointerCancel: () => void;
}

/**
 * Returns what an element needs to hear a wipe.
 *
 * @param onSwipe - Gets 1 for the next cabin, which comes from the right, and -1 for the one before.
 */
export function useSwipe(onSwipe: (side: 1 | -1) => void): Swipe {
  const start = useRef<{ readonly x: number; readonly y: number }>(undefined);
  return {
    onPointerDown: ({ clientX, clientY, isPrimary }) => {
      start.current = isPrimary ? { x: clientX, y: clientY } : undefined; // two fingers are no wipe
    },
    onPointerUp: ({ clientX, clientY }) => {
      const { current: from } = start;
      start.current = undefined;
      if (from === undefined) return;
      const [x, y] = [clientX - from.x, clientY - from.y];
      if (Math.abs(x) >= LEAST && Math.abs(x) > FLATNESS * Math.abs(y)) onSwipe(x < 0 ? 1 : -1);
    },
    onPointerCancel: () => {
      start.current = undefined;
    },
  };
}
