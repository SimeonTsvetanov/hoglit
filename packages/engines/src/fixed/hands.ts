// What the reader does with his hands on fixed pages: a tap, two taps, and the wheel. Fingers that move stand in follow-fingers.ts.
import type { PagesOptions } from "@app/core/contracts";
import { type FingerParts, followFingers } from "./follow-fingers.ts";
import { fromMiddle } from "./from-middle.ts";
import type { Stage } from "./stage.ts";
import { keepInside, type Point, zoomAt, zoomByTaps } from "./zoom.ts";

/** What the hands move, and who hears of them. */
type HandParts = FingerParts & Pick<PagesOptions<HTMLElement>, "onTap" | "isMiddle">;

/** So soon the second of two taps comes. */
const SECOND_TAP_MS = 280;
/** So near to the first, in CSS pixels: a thumb does not meet the same place twice. */
const SECOND_TAP_NEAR = 40;
/** How much larger the wheel makes a page, as a power of e for each pixel. */
const WHEEL_ZOOM = 0.01;

/** Listens until the stage is closed. */
export function followHands(parts: HandParts): void {
  followFingers(parts); // first, because it keeps the click of a finger that has moved from the taps
  followTaps(parts);
  followWheel(parts.stage);
}

function followTaps({ stage, onTap, isMiddle }: HandParts): void {
  const { element } = stage;
  let waiting: (Point & { readonly timer: ReturnType<typeof setTimeout> }) | undefined;
  element.addEventListener("click", ({ clientX: x, clientY: y }) => {
    const { left, width } = element.getBoundingClientRect();
    const across = Math.min(1, Math.max(0, (x - left) / width));
    const first = waiting;
    waiting = undefined;
    clearTimeout(first?.timer);
    if (first !== undefined && Math.hypot(x - first.x, y - first.y) < SECOND_TAP_NEAR) {
      const at = fromMiddle(element, { x, y });
      stage.look(zoomByTaps(stage.frame(), stage.view(), stage.rest(), at), true);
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

/** With Ctrl, which is also what two fingers on a touchpad send, the wheel makes the page larger. Without it moves a larger page. */
function followWheel(stage: Stage): void {
  const turnWheel = (event: WheelEvent): void => {
    const { ctrlKey, deltaX, deltaY, clientX, clientY } = event;
    const [frame, view] = [stage.frame(), stage.view()];
    if (ctrlKey) {
      event.preventDefault(); // or the window grows
      const at = fromMiddle(stage.element, { x: clientX, y: clientY });
      stage.look(zoomAt(frame, view, Math.exp(-deltaY * WHEEL_ZOOM), at));
    } else if (view.scale > 1) {
      stage.look(keepInside(frame, { ...view, x: view.x - deltaX, y: view.y - deltaY }));
    }
  };
  stage.element.addEventListener("wheel", turnWheel, { passive: false });
}
