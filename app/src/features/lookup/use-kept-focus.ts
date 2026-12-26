// The keyboard stays where it was when the button goes that was just pressed.
import { type RefObject, useEffect, useRef } from "react";

/**
 * Gives the focus away whenever nothing has it any more.
 *
 * @param to - `"here"`: the element of the ref, which needs `tabIndex={-1}`. `"heading"`: that of the screen around it, when all
 * that was below has changed.
 *
 * @example
 * const place = useKeptFocus("here");
 * return <div ref={place} tabIndex={-1}>…</div>;
 */
export function useKeptFocus(to: "here" | "heading"): RefObject<HTMLDivElement | null> {
  const place = useRef<HTMLDivElement>(null);
  // After every change, because any of them can take the button away.
  useEffect(() => {
    if (document.activeElement !== document.body) return;
    const heading = place.current?.closest("[data-screen]")?.querySelector("h1");
    (to === "here" ? place.current : heading)?.focus({ preventScroll: true });
  });
  return place;
}
