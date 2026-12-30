// The two handles under a selection, drawn like those of a phone: a drop whose tip points at the edge of the first or the last
// letter. They stand in our page and not in the frame, so a finger on them is heard in every browser.
import type { Point } from "./carets.ts";

/** Where the edge of a selection is: the lower end of the letter there, in the window. */
export interface Edge extends Point {
  /** The height of the line above the point. */
  readonly height: number;
}

/** Which edge of the selection. */
export type EdgeName = "from" | "to";

/** What a finger does with a handle. */
export interface HandleListener {
  /** It begins to move. */
  readonly onStart: (edge: EdgeName) => void;
  /** Gets the point of the text that the handle means, which is above the finger. */
  readonly onMove: (at: Point) => void;
  readonly onEnd: () => void;
}

/** The pair of handles. */
export interface SelectionHandles {
  /** Shows them at the two edges. */
  readonly place: (edges: Readonly<Record<EdgeName, Edge>>, colour: string) => void;
  readonly hide: () => void;
}

/** The drop, and the square around it that a finger hits, in CSS pixels. */
const DROP = 22;
const TARGET = 48;

/**
 * Makes the handles over the pages.
 *
 * @param root - The root of the paginator, in which the frame stands. They go with it.
 */
export function createHandles(root: ShadowRoot, listener: HandleListener): SelectionHandles {
  const handles = { from: createHandle("from"), to: createHandle("to") };
  /** Where the finger took the handle, seen from the middle of the line that it means. */
  let grip: Point | undefined;
  /** Whether it has moved: a finger that only touches it changes nothing. */
  let isMoving = false;
  const edges: Partial<Record<EdgeName, Edge>> = {};
  for (const name of ["from", "to"] as const) {
    const { target } = handles[name];
    target.addEventListener("pointerdown", (event) => {
      const edge = edges[name];
      if (edge === undefined || !event.isPrimary || event.button !== 0) return;
      event.preventDefault(); // or a mouse would take the focus from the book and select what lies below
      target.setPointerCapture(event.pointerId);
      grip = { x: event.clientX - edge.x, y: event.clientY - (edge.y - edge.height / 2) };
    });
    target.addEventListener("pointermove", ({ clientX, clientY }) => {
      if (grip === undefined) return;
      if (!isMoving) listener.onStart(name);
      isMoving = true;
      listener.onMove({ x: clientX - grip.x, y: clientY - grip.y });
    });
    for (const type of ["pointerup", "pointercancel"]) {
      target.addEventListener(type, () => {
        const hasMoved = isMoving;
        [grip, isMoving] = [undefined, false];
        if (hasMoved) listener.onEnd();
      });
    }
    // The page takes a tap for a turn, and a handle is no page.
    target.addEventListener("click", (event) => {
      event.stopPropagation();
    });
  }
  return {
    place: (next, colour) => {
      const { left, top, width } = root.host.getBoundingClientRect();
      for (const name of ["from", "to"] as const) {
        const edge = next[name];
        const { target, drop } = handles[name];
        edges[name] = edge;
        const x = edge.x - left;
        // It hangs outside of the selection, and inwards only where the window ends.
        const hangsLeft = name === "from" ? x >= DROP : x > width - DROP;
        Object.assign(target.style, {
          left: `${String(x - TARGET / 2 + (hangsLeft ? -DROP : DROP) / 2)}px`,
          top: `${String(edge.y - top)}px`,
        });
        Object.assign(drop.style, {
          background: colour,
          borderRadius: hangsLeft ? "50% 0 50% 50%" : "0 50% 50% 50%",
        });
        if (!target.isConnected) root.append(target);
      }
    },
    hide: () => {
      [grip, isMoving] = [undefined, false];
      for (const { target } of Object.values(handles)) target.remove();
    },
  };
}

/** Makes one handle: the drop, and around it as much room as a finger needs. */
function createHandle(edge: EdgeName): {
  readonly target: HTMLElement;
  readonly drop: HTMLElement;
} {
  const target = document.createElement("div");
  target.ariaHidden = "true"; // a screen reader selects in its own way
  target.dataset["handle"] = edge;
  Object.assign(target.style, {
    position: "absolute",
    zIndex: "1", // over the next piece of a roll
    width: `${String(TARGET)}px`,
    height: `${String(TARGET)}px`,
    touchAction: "none",
    cursor: "grab",
  });
  target.style.setProperty("-webkit-tap-highlight-color", "transparent");
  const drop = document.createElement("div");
  Object.assign(drop.style, {
    width: `${String(DROP)}px`,
    height: `${String(DROP)}px`,
    margin: "0 auto",
  });
  target.append(drop);
  return { target, drop };
}
