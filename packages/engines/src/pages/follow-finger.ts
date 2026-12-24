// A finger that is dragged across the page takes it along, and turns it when it lets go far enough or fast enough. A mouse
// that is dragged selects text, as everywhere.
import type { PagesOptions, TurnWay } from "@app/core/contracts";
import type { Paginator } from "../vendor/foliate-js/paginator.js";
import { type PageSlide, sideOf } from "./page-slide.ts";

/** What the finger moves, and who hears of it. */
interface FingerPath extends Pick<PagesOptions<HTMLElement>, "onSwipe"> {
  readonly paginator: Paginator;
  readonly slide: Pick<PageSlide, "drag" | "settle">;
}

/** A shorter way is a tap. The copied engine gives a finger as much. */
const STILL_A_TAP = 10;
/** So much of a page turns it, however slow the finger is. */
const FAR = 0.25;
/** So many pixels in a millisecond turn it, however short the way was. */
const FAST = 0.35;
/** A finger that has rested so long before it left was not fast any more. */
const RESTED_MS = 80;
/** Of the way of the finger, where the piece has no page that way: nobody knows yet what comes from there. */
const HELD_BACK = 0.3;

/** One finger on its way, from its first touch. */
interface Drag {
  readonly from: Touch;
  x: number;
  /** In pixels a millisecond, over the last piece of the way. */
  speed: number;
  at: number;
  isTurning: boolean;
}

/**
 * Listens for fingers.
 *
 * @param target - Where they arrive: the document in the frame, or the veil over it.
 * @param hasSelection - Whether text is selected. Then the finger moves the end of that, and not the page.
 */
export function followFinger(
  target: Document | HTMLElement,
  { paginator, slide, onSwipe }: FingerPath,
  hasSelection: () => boolean,
): void {
  if (onSwipe === undefined) return;
  let drag: Drag | undefined;
  const letGo = (): void => {
    if (drag?.isTurning === true) slide.settle();
    drag = undefined;
  };
  hear(target, "touchstart", ({ touches, timeStamp }) => {
    letGo();
    const [from] = touches;
    const isZoomed = (window.visualViewport?.scale ?? 1) > 1.01; // a finger then moves the window over the page
    if (from === undefined || touches.length > 1 || isZoomed) return;
    drag = { from, x: 0, speed: 0, at: timeStamp, isTurning: false };
  });
  // Not passive: a finger that turns the page must do nothing else.
  hear(
    target,
    "touchmove",
    (event) => {
      const [now] = event.touches;
      if (drag === undefined || now === undefined) return;
      if (event.touches.length > 1 || hasSelection()) {
        letGo();
        return;
      }
      const x = now.screenX - drag.from.screenX;
      const y = now.screenY - drag.from.screenY;
      if (!drag.isTurning) {
        if (Math.hypot(x, y) < STILL_A_TAP) return;
        drag.isTurning = Math.abs(x) > Math.abs(y);
        if (!drag.isTurning) {
          letGo();
          return;
        }
      }
      if (event.cancelable) event.preventDefault();
      drag.speed = (x - drag.x) / Math.max(1, event.timeStamp - drag.at);
      drag.x = x;
      drag.at = event.timeStamp;
      slide.drag(hasPageBeside(paginator, wayOf(paginator, x)) ? x : x * HELD_BACK);
    },
    false,
  );
  hear(target, "touchend", ({ timeStamp }) => {
    if (drag?.isTurning !== true || !isTurn(drag, timeStamp, paginator.size)) {
      letGo();
      return;
    }
    const { x } = drag;
    drag = undefined; // the page stays where the finger has left it until the turn takes it on from there
    onSwipe(wayOf(paginator, x));
  });
  hear(target, "touchcancel", letGo);
}

function hear(
  target: Document | HTMLElement,
  type: "touchstart" | "touchmove" | "touchend" | "touchcancel",
  listener: (event: TouchEvent) => void,
  passive = true,
): void {
  const listen = (event: Event): void => {
    listener(event as TouchEvent); // because of its type
  };
  target.addEventListener(type, listen, { passive });
}

/** Says whether a finger that has just left turns the page: it went far enough, or it threw it. */
function isTurn({ x, at, speed }: Drag, leftAt: number, size: number): boolean {
  const isFast = Math.abs(speed) > FAST && leftAt - at <= RESTED_MS;
  return isFast ? Math.sign(speed) === Math.sign(x) : Math.abs(x) >= FAR * size;
}

/** Returns the way of the page that comes in when the old one is pushed to a side. */
function wayOf(paginator: Paginator, x: number): TurnWay {
  return Math.sign(x) === -sideOf(paginator, "forward") ? "forward" : "back";
}

function hasPageBeside({ page, pages }: Paginator, way: TurnWay): boolean {
  return way === "forward" ? page < pages - 2 : page > 1; // the engine counts an empty page at each end too
}
