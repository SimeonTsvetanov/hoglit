// The body for a browser: the keys of a keyboard, and of a page turner that says it is one. A press in the frame of a book
// reaches the window too, because the pages pass it on.
import type { TurnWay } from "@app/core/contracts";
import type { KeysPort } from "./port.ts";

const WAYS: Readonly<Record<string, TurnWay>> = {
  ArrowRight: "forward",
  ArrowDown: "forward",
  PageDown: "forward",
  " ": "forward",
  ArrowLeft: "back",
  ArrowUp: "back",
  PageUp: "back",
};

/** Where every key belongs to what has the focus: something to write in or to choose from. */
const TAKES_KEYS = "input, textarea, select, [contenteditable]:not([contenteditable=false])";
/** What Space presses. */
const TAKES_SPACE = "button, a[href], summary, [role=button]";

/** Returns the way in which a key turns, or nothing when it is meant for something else. */
function readWay(event: KeyboardEvent): TurnWay | undefined {
  const { key, target } = event;
  if (event.defaultPrevented || event.isComposing) return undefined;
  if (event.ctrlKey || event.altKey || event.metaKey) return undefined; // a command of the browser, such as Alt and an arrow
  const isIn = (elements: string): boolean =>
    target instanceof Element && target.closest(elements) !== null;
  if (isIn(TAKES_KEYS) || (key === " " && isIn(TAKES_SPACE))) return undefined;
  if (!event.shiftKey) return Object.hasOwn(WAYS, key) ? WAYS[key] : undefined;
  return key === " " ? "back" : undefined; // as every browser scrolls
}

/** Listens to the keys of the browser's window. */
export function createWebKeys(): KeysPort {
  return {
    listen: (onTurn) => {
      const hear = (event: KeyboardEvent): void => {
        const way = readWay(event);
        if (way === undefined) return;
        event.preventDefault(); // or the browser would scroll something as well
        if (!event.repeat) onTurn(way);
      };
      window.addEventListener("keydown", hear);
      return () => {
        window.removeEventListener("keydown", hear);
      };
    },
  };
}
