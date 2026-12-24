// A swipe to the side: to the month or the year before or after.
import { type PointerEvent, useRef } from "react";

/** A shorter way is a tap by a hand that is not still. */
const SHORTEST_WAY = 48;

/** What the element needs that is swiped. Its style lets only the way up and down to the browser: `touch-action: pan-y`. */
export interface Swipe {
  readonly onPointerDown: (event: PointerEvent) => void;
  readonly onPointerUp: (event: PointerEvent) => void;
}

/** Tells a swipe from a tap and from scrolling. Whoever swipes to the left wants what comes later, as with a page. */
export function useSwipe(onSwipe: (way: "earlier" | "later") => void): Swipe {
  const start = useRef<{ readonly x: number; readonly y: number }>(undefined);
  return {
    onPointerDown: ({ clientX, clientY, isPrimary }) => {
      start.current = isPrimary ? { x: clientX, y: clientY } : undefined; // two fingers are no swipe
    },
    onPointerUp: ({ clientX, clientY }) => {
      if (start.current === undefined) return;
      const [across, down] = [clientX - start.current.x, clientY - start.current.y];
      start.current = undefined;
      if (Math.abs(across) < SHORTEST_WAY || Math.abs(across) < 2 * Math.abs(down)) return;
      onSwipe(across < 0 ? "later" : "earlier");
    },
  };
}
