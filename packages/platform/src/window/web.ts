// The body for a browser. A browser without the two foldable APIs works as well: it has no hinge and lies flat.
import { createSubscribers } from "@app/core/contracts";
import { readHinge } from "./hinge.ts";
import type { FullScreen, WindowPort, WindowShape } from "./port.ts";

/** Viewport Segments and Device Posture, which the types of TypeScript 7.1 do not know yet. */
interface FoldableWindow {
  readonly viewport?: { readonly segments?: readonly DOMRect[] | null };
  readonly navigator: Navigator & {
    readonly devicePosture?: EventTarget & { readonly type: string };
  };
}

/** Reads the shape of the browser's window now. */
function readShape({ viewport, navigator }: FoldableWindow): WindowShape {
  // Not innerWidth: on a mobile page it keeps an old value when the window becomes narrower.
  const { clientWidth, clientHeight } = document.documentElement;
  return {
    width: clientWidth,
    height: clientHeight,
    hinge: readHinge(viewport?.segments ?? []),
    posture: navigator.devicePosture?.type === "folded" ? "halfOpen" : "flat",
  };
}

/** Compares two shapes by their text: `readShape` always writes the same fields in the same order. */
function isSame(one: WindowShape, other: WindowShape): boolean {
  return JSON.stringify(one) === JSON.stringify(other);
}

/** Calls back whenever the shape may have changed. */
function listenToWindow({ navigator }: FoldableWindow, update: () => void): void {
  window.addEventListener("resize", update);
  navigator.devicePosture?.addEventListener("change", update);
  // A hinge can come and go without a resize. "1" and not "2": also a device that folds twice then leaves it.
  for (const axis of ["horizontal", "vertical"]) {
    matchMedia(`(${axis}-viewport-segments: 1)`).addEventListener("change", update);
  }
}

/** Reads the browser's window and listens to it for as long as the page lives. Made once, by the composition root. */
export function createWebWindow(): WindowPort {
  const foldable: FoldableWindow = window;
  const subscribers = createSubscribers((cause) => {
    console.error(
      "A function given to the subscribe of platform.window failed. The cause follows; repair that function.",
      cause,
    );
  });
  let shape = readShape(foldable);
  /** One for the life of the page: it remembers what the reader has chosen. */
  let fullScreen: Promise<FullScreen | undefined> | undefined;
  listenToWindow(foldable, () => {
    const next = readShape(foldable);
    // One change can come as several events: a resize, and a hinge that has come or gone.
    if (isSame(shape, next)) return;
    shape = next;
    subscribers.callAll();
  });
  return {
    current: () => shape,
    subscribe: subscribers.add,
    openFullScreen: () =>
      (fullScreen ??= import("./full-screen.ts").then((file) => file.openWebFullScreen())),
  };
}
