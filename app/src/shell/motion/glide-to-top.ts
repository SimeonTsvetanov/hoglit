// The glide of a list back to its top: after a book is closed, the shelf shows its beginning again.
import { startMovement } from "./movement.ts";

/** Long enough to be seen, and over before a scene above it asks where things stand: the earliest asks after 480 ms. */
const GLIDE_MS = 400;
/** With one of these the reader has taken over. */
const TOUCHES = ["pointerdown", "wheel", "keydown", "touchmove"] as const;

/** Finds what scrolls around an element and is away from its top: the nearest such box above it. */
function scrolledAround(inside: Element): HTMLElement | undefined {
  for (let box = inside.parentElement; box !== null; box = box.parentElement) {
    if (box.scrollTop > 0) return box;
  }
  return undefined;
}

/**
 * Says how far what scrolls around an element is from its top, in pixels: so far `glideToTop` would move everything in it.
 *
 * @example
 * const willBeSeen = cover.getBoundingClientRect().bottom + farFromTop(cover) <= window.innerHeight;
 */
export function farFromTop(inside: Element): number {
  return scrolledAround(inside)?.scrollTop ?? 0;
}

/**
 * Glides what scrolls around an element back to its top, fast at first and softly at the end. Nothing happens when it is there
 * already. When nothing may move it is there at once. A touch, the wheel or a key ends it where it is.
 *
 * @param inside - Anything that lies in the list.
 * @returns The function that ends it where it is.
 * @example
 * useLayoutEffect(() => (foot.current === null ? undefined : glideToTop(foot.current)), [closed]);
 */
export function glideToTop(inside: Element): () => void {
  const box = scrolledAround(inside);
  if (box === undefined) return () => undefined;
  const from = box.scrollTop;
  const ending = new AbortController();
  const stop = startMovement((elapsedMs) => {
    const part = Math.min(elapsedMs / GLIDE_MS, 1);
    box.scrollTop = from * (1 - part) ** 3;
    if (part < 1) return "moving";
    ending.abort();
    return "still";
  });
  const end = (): void => {
    ending.abort();
    stop();
  };
  const heard = { capture: true, passive: true, signal: ending.signal };
  for (const touch of TOUCHES) window.addEventListener(touch, end, heard);
  return end;
}
