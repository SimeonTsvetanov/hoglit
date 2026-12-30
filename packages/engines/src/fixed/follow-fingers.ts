// Fingers and the mouse on fixed pages: one turns the page, or moves it when it is larger than the window; two make it larger.
import type { PagesOptions, TurnWay } from "@app/core/contracts";
import { beginSwipe, STILL_A_TAP, type Swipe } from "@app/engines/pages/renderers";
import type { Movable } from "./stage.ts";
import { fromMiddle } from "./from-middle.ts";
import { isWiderThanWindow, keepInside, type Point, zoomAt } from "./zoom.ts";

/** What the fingers move, and who hears of a turn. */
export interface FingerParts extends Pick<PagesOptions<HTMLElement>, "onSwipe"> {
  readonly stage: Movable;
  readonly hasBeside: (way: TurnWay) => boolean;
}

/** Of the way of the finger, where no page comes in. */
const HELD_BACK = 0.3;

/** One finger or the mouse on its way. */
interface Drag {
  readonly swipe: Swipe;
  readonly from: Point;
  /** Where it was the last time. */
  last: Point;
  does: "nothing" | "turn" | "move";
}

/** Listens until the stage is closed. A click behind a finger that has moved is heard by nobody. */
export function followFingers(parts: FingerParts): void {
  const { element } = parts.stage;
  const drags = createDrags(parts);
  const fingers = new Map<number, Point>();
  let hasMoved = false;
  const lift = (event: PointerEvent): void => {
    if (fingers.delete(event.pointerId) && fingers.size === 0) {
      drags.end(event.timeStamp, event.type === "pointercancel");
    }
  };
  element.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    element.setPointerCapture(event.pointerId);
    if (fingers.size === 0) {
      hasMoved = false;
      drags.begin(pointOf(event), event.timeStamp);
    } else {
      hasMoved = true;
      drags.end(event.timeStamp, true); // because two fingers do something else
    }
    fingers.set(event.pointerId, pointOf(event));
  });
  element.addEventListener("pointermove", (event) => {
    const before = fingers.get(event.pointerId);
    if (before === undefined) return;
    const now = pointOf(event);
    const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1];
    fingers.set(event.pointerId, now);
    if (other !== undefined) pinch(parts.stage, other, before, now);
    else if (drags.follow(now, event)) hasMoved = true;
  });
  element.addEventListener("pointerup", lift);
  element.addEventListener("pointercancel", lift);
  const swallow = (event: Event): void => {
    if (hasMoved) event.stopImmediatePropagation();
    hasMoved = false;
  };
  element.addEventListener("click", swallow, true);
}

/** Follows the one finger that turns or moves the pages. */
function createDrags({ stage, onSwipe, hasBeside }: FingerParts): {
  readonly begin: (from: Point, at: number) => void;
  /** Returns whether the finger has moved, and so will be no tap. */
  readonly follow: (now: Point, event: PointerEvent) => boolean;
  readonly end: (at: number, isGivenUp: boolean) => void;
} {
  let drag: Drag | undefined;
  /** Returns the way of the pages that come in when the old ones are pushed to a side. */
  const wayOf = (x: number): TurnWay =>
    Math.sign(x) === -stage.sideOf("forward") ? "forward" : "back";
  const choose = (x: number, y: number, isMouse: boolean): Drag["does"] => {
    const isAcross = Math.abs(x) > Math.abs(y);
    const view = stage.view();
    if (isWiderThanWindow(stage.frame(), view) || (!isAcross && view.scale > 1)) return "move";
    return isAcross && !isMouse && onSwipe !== undefined ? "turn" : "nothing";
  };
  const moveBy = (x: number, y: number): void => {
    const view = stage.view();
    stage.look(keepInside(stage.frame(), { ...view, x: view.x + x, y: view.y + y }));
  };
  return {
    begin: (from, at) => {
      drag = { swipe: beginSwipe(at), from, last: from, does: "nothing" };
    },
    follow: (now, { pointerType, timeStamp }) => {
      if (drag === undefined) return false;
      const [x, y] = [now.x - drag.from.x, now.y - drag.from.y];
      if (drag.does === "nothing") {
        if (Math.hypot(x, y) < STILL_A_TAP) return false;
        drag.does = choose(x, y, pointerType === "mouse");
      }
      if (drag.does === "move") moveBy(now.x - drag.last.x, now.y - drag.last.y);
      if (drag.does === "turn") {
        drag.swipe.follow(x, timeStamp);
        stage.drag(hasBeside(wayOf(x)) ? x : x * HELD_BACK);
      }
      drag.last = now;
      return true;
    },
    end: (at, isGivenUp) => {
      const ended = drag;
      drag = undefined;
      if (ended?.does !== "turn") return;
      if (isGivenUp || !ended.swipe.turns(at, stage.element.clientWidth)) stage.settle();
      // Else the pages stay where the finger has left them until the turn takes them on from there.
      else onSwipe?.(wayOf(ended.swipe.x()));
    },
  };
}

/** One of two fingers has moved: the page grows as they part, and goes along with the point between them. */
function pinch(stage: Movable, other: Point, before: Point, now: Point): void {
  const apart = (one: Point): number => Math.max(1, Math.hypot(one.x - other.x, one.y - other.y));
  const middle = (one: Point): Point =>
    fromMiddle(stage.element, { x: (one.x + other.x) / 2, y: (one.y + other.y) / 2 });
  const [from, to] = [middle(before), middle(now)];
  const frame = stage.frame();
  const grown = zoomAt(frame, stage.view(), apart(now) / apart(before), from);
  const moved = { ...grown, x: grown.x + to.x - from.x, y: grown.y + to.y - from.y };
  stage.look(keepInside(frame, moved));
}

const pointOf = ({ clientX: x, clientY: y }: PointerEvent): Point => ({ x, y });
