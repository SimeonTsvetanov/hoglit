// Where the keyboard is after a screen has closed or been covered. Without this the browser would drop the focus, and the
// next Tab would start again at the top of the window.
import { type FocusEvent, type RefObject, useEffect, useEffectEvent, useRef } from "react";
import type { ScreenName } from "./feature.ts";
import type { ShownScreen } from "./lay-out-screens.ts";

/** What the element around all screens needs, and a way to send the focus back there. */
interface ScreenFocus {
  readonly ref: RefObject<HTMLElement | null>;
  readonly onFocus: (event: FocusEvent<HTMLElement>) => void;
  /** Puts the focus into the screens, for a control outside them that is about to disappear. */
  readonly returnFocus: () => void;
}

/** Tells whether an element is there, on a screen that nothing covers. */
const isUsable = <Kind extends Element>(element: Kind | null | undefined): element is Kind =>
  element?.isConnected === true && element.closest("[inert]") === null;

/**
 * Keeps the focus on something the reader can use, whenever screens open, close or trade places.
 *
 * A new screen takes it by itself, with its heading or, in an alert, with its first button (`use-frame.ts`). This hook
 * looks after the other cases.
 *
 * A screen may move what had the focus while another one covered it, such as the cover of the book that was read just now.
 * Drawn anew, it is another element: give it an `id`, and the focus finds it again.
 *
 * @param shown - All screens, from bottom to top.
 * @param newest - The screen opened last. It can be closed by now.
 */
export function useScreenFocus(
  shown: readonly ShownScreen[],
  newest: ScreenName | undefined,
): ScreenFocus {
  const ref = useRef<HTMLElement>(null);
  /** Screen → what had the focus in it. The screen that had it last stands last. */
  const lastUsed = useRef(new Map<Element, HTMLElement>());

  function findLastUsed(screen: Element): HTMLElement | null | undefined {
    const used = lastUsed.current.get(screen);
    return used?.isConnected === false ? document.getElementById(used.id) : used;
  }

  /** Lists where the focus can go, the best place first. */
  function findPlaces(): readonly HTMLElement[] {
    const used = [...lastUsed.current.keys()].reverse();
    const fromTheTop = [...(ref.current?.querySelectorAll("[data-screen]") ?? [])].reverse();
    // A new screen that is still loading. Were the focus to wait on the other page, it would count as used last, and
    // return there and not to the button that opened the new one.
    const loading = fromTheTop.filter(
      (screen) => screen.getAttribute("data-screen") === newest && !lastUsed.current.has(screen),
    );
    return [...loading, ...used, ...fromTheTop]
      .flatMap((screen) => [
        findLastUsed(screen),
        screen.querySelector<HTMLElement>("h1"),
        screen.querySelector<HTMLElement>("[data-part]"), // while the screen loads, only its place can take it
      ])
      .filter(isUsable);
  }

  function returnFocus(): void {
    for (const place of findPlaces()) {
      // The reader has left each screen scrolled to a certain place, and it stays there.
      place.focus({ preventScroll: true });
      if (document.activeElement === place) return; // because it may be hidden or disabled by now
    }
  }

  const keepFocus = useEffectEvent(() => {
    for (const screen of lastUsed.current.keys()) {
      if (!screen.isConnected) lastUsed.current.delete(screen);
    }
    const holder = document.activeElement;
    if (holder !== document.body && isUsable(holder)) return;
    returnFocus();
  });

  // Not after every drawing: a reader who has tapped beside everything has no focus, and a small change of the window
  // must not give it back to a text field and bring up the keyboard.
  const seen = shown.flatMap(({ name, isCovered }) => (isCovered ? [] : [name])).join(" ");
  useEffect(() => {
    keepFocus();
  }, [seen]);

  return {
    ref,
    onFocus: ({ target }) => {
      const screen = target.closest("[data-screen]");
      if (screen === null) return;
      // Taken out first: a Map keeps the place of a key it already has.
      lastUsed.current.delete(screen);
      lastUsed.current.set(screen, target);
    },
    returnFocus,
  };
}
