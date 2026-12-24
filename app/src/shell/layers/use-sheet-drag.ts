// Pulling a sheet down with a finger closes it, as everywhere on a phone.
import { type PointerEvent, type RefObject, useRef } from "react";
import { shortTime } from "../look/index.ts";

/** So far down it closes when the finger lets go, in CSS pixels. */
const FAR = 110;
/** Or so fast, in CSS pixels a millisecond, once it has gone a little way. */
const FAST = 0.5;
const A_LITTLE = 24;

/** A pull that is going on. */
interface Pull {
  readonly from: number;
  readonly since: number;
}

/** What the head of the sheet needs, where it is taken hold of. */
interface SheetDrag {
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerUp: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerCancel: (event: PointerEvent<HTMLElement>) => void;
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
      const isOnButton = (event.target as Element).closest("button") !== null; // because only elements are pressed
      if (!event.isPrimary || event.button !== 0 || isOnButton) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      pull.current = { from: event.clientY, since: event.timeStamp };
    },
    onPointerMove: (event) => {
      if (pull.current === undefined || panel.current === null) return;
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
  };
}
