// What the reader does with his hands on fixed pages: a tap, two taps, and the wheel. Fingers that move stand in follow-fingers.ts.
import type { PagesOptions } from "@app/core/contracts";
import { type FingerParts, followFingers } from "./follow-fingers.ts";
import { fromMiddle } from "./from-middle.ts";
import type { Movable } from "./stage.ts";
import { followTaps } from "./taps.ts";
import { keepInside, zoomAt, zoomByTaps } from "./zoom.ts";

/** What the hands move, and who hears of them. */
type HandParts = FingerParts & Pick<PagesOptions<HTMLElement>, "onTap" | "isMiddle">;

/** How much larger the wheel makes a page, as a power of e for each pixel. */
export const WHEEL_ZOOM = 0.01;

/** Listens until the stage is closed. */
export function followHands(parts: HandParts): void {
  followFingers(parts); // first, because it keeps the click of a finger that has moved from the taps
  const { stage } = parts;
  const { element } = stage;
  followTaps({
    ...{ ...parts, element },
    onTwoTaps: (at) => {
      stage.look(
        zoomByTaps(stage.frame(), stage.view(), stage.rest(), fromMiddle(element, at)),
        true,
      );
    },
  });
  followWheel(parts.stage);
}

/** With Ctrl, which is also what two fingers on a touchpad send, the wheel makes the page larger. Without it moves a larger page. */
function followWheel(stage: Movable): void {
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
