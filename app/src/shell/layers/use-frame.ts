// What every frame shares, that of a screen, that of an alert and one that a feature draws itself (feature.reader): where the
// focus begins, and how Escape closes.
import { type RefObject, useEffect, useEffectEvent, useRef } from "react";
import { closeScreen } from "./address.ts";
import { useCurrentScreen } from "./current-screen.ts";

/** What a frame needs to draw itself. */
interface Frame<First extends HTMLElement> {
  /** For the element that gets the focus once, when the frame is first drawn, unless a field in the frame has taken it. */
  readonly first: RefObject<First | null>;
  /** Closes the screen that stands in the frame. */
  readonly close: () => void;
}

/**
 * Gives a frame its first focus and its Escape.
 *
 * @param canClose - Whether the frame offers a way out of its own. Without one Escape does nothing either.
 */
export function useFrame<First extends HTMLElement>(canClose: boolean): Frame<First> {
  const { name } = useCurrentScreen();
  const close = (): void => {
    closeScreen(name);
  };
  useCloseOnEscape(canClose, close);
  return { first: useFocusAtFirst<First>(), close };
}

function useFocusAtFirst<First extends HTMLElement>(): RefObject<First | null> {
  const ref = useRef<First>(null);
  const { takesFocus } = useCurrentScreen();
  // An event and not a dependency: when the screen above closes, the focus belongs to what opened it, not to this element.
  const focusAtFirst = useEffectEvent(() => {
    // Without a holder it was on the stand-in, which this screen has just replaced: on its Close button, say.
    const isLost = document.activeElement === document.body;
    // What stands in the frame is drawn first, and a field in it may have taken it: that of a search.
    const isTaken =
      document.activeElement instanceof HTMLInputElement &&
      ref.current?.closest("[data-screen]")?.contains(document.activeElement) === true;
    // A sheet is still below the edge of the window now: the browser would scroll it into sight, and it would jump.
    if ((takesFocus && !isTaken) || isLost) ref.current?.focus({ preventScroll: true });
  });
  useEffect(() => {
    focusAtFirst();
  }, []);
  return ref;
}

/** Closes the top screen with Escape, unless something in it has used the key itself (`preventDefault`). */
function useCloseOnEscape(canClose: boolean, close: () => void): void {
  const { isTop } = useCurrentScreen();
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    // Escape also ends the choice of a word on a keyboard for Japanese or Chinese (`isComposing`). `repeat`: a key held
    // down closes one screen and not all of them.
    const isMeantForUs =
      event.key === "Escape" && !event.defaultPrevented && !event.isComposing && !event.repeat;
    if (!isMeantForUs || !isTop || !canClose) return;
    event.preventDefault(); // because the screen below is the top one before this same key press has ended
    close();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent): void => {
      onKeyDown(event);
    };
    document.addEventListener("keydown", listener);
    return () => {
      document.removeEventListener("keydown", listener);
    };
  }, []);
}
