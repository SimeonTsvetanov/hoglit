// One tap or two on pages that are pictures.
import type { PagesOptions } from "@app/core/contracts";
import type { Point } from "./zoom.ts";

/** Who hears of them. */
interface TapParts extends Pick<PagesOptions<HTMLElement>, "onTap" | "isMiddle"> {
  readonly element: HTMLElement;
  /** Gets a point of our page. */
  readonly onTwoTaps: (at: Point) => void;
}

/** So soon the second of two taps comes. */
const SECOND_TAP_MS = 280;
/** So near to the first, in CSS pixels: a thumb does not meet the same place twice. */
const SECOND_TAP_NEAR = 40;

/** Listens as long as the element is there. */
export function followTaps({ element, onTap, isMiddle, onTwoTaps }: TapParts): void {
  let waiting: (Point & { readonly timer: ReturnType<typeof setTimeout> }) | undefined;
  element.addEventListener("click", ({ clientX: x, clientY: y }) => {
    const { left, width } = element.getBoundingClientRect();
    const across = Math.min(1, Math.max(0, (x - left) / width));
    const first = waiting;
    waiting = undefined;
    clearTimeout(first?.timer);
    if (first !== undefined && Math.hypot(x - first.x, y - first.y) < SECOND_TAP_NEAR) {
      onTwoTaps({ x, y });
      return;
    }
    if (isMiddle?.(across) !== true) {
      onTap(across); // at once, because a turn may not wait
      return;
    }
    const timer = setTimeout(() => {
      waiting = undefined;
      if (element.isConnected) onTap(across);
    }, SECOND_TAP_MS);
    waiting = { x, y, timer };
  });
}
