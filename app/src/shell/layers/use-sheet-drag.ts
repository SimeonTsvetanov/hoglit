// Pulling a sheet down with a finger closes it, as everywhere on a phone.
import { type DragEvent, type PointerEvent, type RefObject, useRef } from "react";
import { shortTime } from "../look/index.ts";

/** So far down it closes when the finger lets go, in CSS pixels. */
const FAR = 110;
/** Or so fast, in CSS pixels a millisecond, once it has gone a little way. */
const FAST = 0.5;
const A_LITTLE = 24;
/** From here on it is a pull. Before that it may be a press on a button that stands there. */
const A_PRESS = 8;

/** A pull that is going on. */
interface Pull {
  readonly from: number;
  readonly since: number;
}

/** What the upper part of the sheet needs, where it is taken hold of. */
interface SheetDrag {
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerUp: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerCancel: (event: PointerEvent<HTMLElement>) => void;
  readonly onDragStart: (event: DragEvent<HTMLElement>) => void;
}

/**
 * Lets the panel follow the finger, and closes the sheet or lets it spring back. It moves `translate`, which the sinking of
 * a closed sheet leaves alone: that goes on from where the finger let go.
 */
export function useSheetDrag(panel: RefObject<HTMLElement | null>, close: () => void): SheetDrag {
  const pull = useRef<Pull>(undefined);
  const wayOf = ({ clientY }: PointerEvent): number =>
    pull.current === undefined ? 0 : Math.max(0, clientY - pull.current.from);

  const letGo = (way: number): void => {
    pull.current = undefined;
    const box = panel.current;
    if (box === null || way === 0) return;
    box.style.translate = "";
    const duration = shortTime();
    if (duration > 0) {
      box.animate([{ translate: `0 ${String(way)}px` }, { translate: "0 0" }], {
        duration,
        easing: "ease-out",
      });
    }
  };

  return {
    onPointerDown: (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      pull.current = { from: event.clientY, since: event.timeStamp };
    },
    onPointerMove: (event) => {
      if (event.buttons === 0) pull.current = undefined; // the mouse let go beside it, before it was a pull
      if (pull.current === undefined || panel.current === null) return;
      const isPulled = event.currentTarget.hasPointerCapture(event.pointerId);
      if (!isPulled && wayOf(event) < A_PRESS) return;
      // From now on a button under the finger is not pressed when it lets go.
      if (!isPulled) event.currentTarget.setPointerCapture(event.pointerId);
      panel.current.style.translate = `0 ${String(wayOf(event))}px`;
    },
    onPointerUp: (event) => {
      if (pull.current === undefined) return;
      const way = wayOf(event);
      const speed = way / Math.max(1, event.timeStamp - pull.current.since);
      if (way > FAR || (way > A_LITTLE && speed > FAST)) {
        pull.current = undefined;
        close();
      } else {
        letGo(way);
      }
    },
    onPointerCancel: (event) => {
      letGo(wayOf(event));
    },
    // Or the mouse would carry away a copy of the picture, and the sheet would stay.
    onDragStart: (event) => {
      event.preventDefault();
    },
  };
}
