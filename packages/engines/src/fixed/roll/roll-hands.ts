// What makes a roll of pages larger: two fingers, two taps, and the wheel with Ctrl. One finger scrolls it, which the browser does itself.
import type { PagesOptions } from "@app/core/contracts";
import { WHEEL_ZOOM } from "../hands.ts";
import { followTaps } from "../taps.ts";
import type { Point } from "../zoom.ts";

/** The size in which the pages are seen. All points count from the corner of the window. */
export interface RollZoom {
  /** Makes them so many times as large around a point. */
  readonly by: (times: number, at: Point) => void;
  /** Two taps at a point: larger, or as wide as the window again. */
  readonly byTaps: (at: Point) => void;
  /** Two fingers that are still down: so many times as large as when they came, and what lay between them goes along. */
  readonly pinch: (times: number, from: Point, to: Point) => void;
  /** They have let go. */
  readonly endPinch: () => void;
}

/** What the hands touch, and who hears of a single tap. */
interface RollHandParts extends Pick<PagesOptions<HTMLElement>, "onTap" | "isMiddle"> {
  readonly element: HTMLElement;
  readonly zoom: RollZoom;
}

/** Listens as long as the element is there. */
export function followRollHands({ element, zoom, onTap, isMiddle }: RollHandParts): void {
  const inWindow = ({ x, y }: Point): Point => {
    const { left, top } = element.getBoundingClientRect();
    return { x: x - left, y: y - top };
  };
  followTaps({
    ...{ element, onTap, isMiddle },
    onTwoTaps: (at) => {
      zoom.byTaps(inWindow(at));
    },
  });
  const turnWheel = (event: WheelEvent): void => {
    if (!event.ctrlKey) return;
    event.preventDefault(); // or the window grows
    zoom.by(Math.exp(-event.deltaY * WHEEL_ZOOM), inWindow({ x: event.clientX, y: event.clientY }));
  };
  element.addEventListener("wheel", turnWheel, { passive: false });
  followPinch(element, inWindow, zoom);
}

function followPinch(
  element: HTMLElement,
  inWindow: (at: Point) => Point,
  { pinch, endPinch }: RollZoom,
): void {
  /** How the two fingers came down. */
  let begun: { readonly apart: number; readonly middle: Point } | undefined;
  const follow = (event: TouchEvent): void => {
    const [one, other] = event.touches;
    if (one === undefined || other === undefined) return;
    if (event.cancelable) event.preventDefault(); // or the browser would scroll as well
    const apart = Math.max(1, Math.hypot(one.clientX - other.clientX, one.clientY - other.clientY));
    const middle = inWindow({
      x: (one.clientX + other.clientX) / 2,
      y: (one.clientY + other.clientY) / 2,
    });
    begun ??= { apart, middle };
    pinch(apart / begun.apart, begun.middle, middle);
  };
  const end = ({ touches }: TouchEvent): void => {
    if (begun === undefined || touches.length > 1) return;
    begun = undefined;
    endPinch();
  };
  element.style.touchAction = "pan-x pan-y"; // the window itself has to stay as it is
  element.addEventListener("touchstart", follow, { passive: false });
  element.addEventListener("touchmove", follow, { passive: false });
  element.addEventListener("touchend", end);
  element.addEventListener("touchcancel", end);
}
