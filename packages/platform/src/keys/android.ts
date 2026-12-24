// The body for the Android app: the keys of a keyboard, which the page hears by itself, and the volume keys, of which only Kotlin
// hears: android/app/src/main/java/com/hoglit/app/keys.
import type { TurnWay } from "@app/core/contracts";
import type { KeysPort, TurnKey } from "./port.ts";

/** How a page calls Kotlin: what Capacitor puts into it, as far as it is used here. */
export interface KeysBridge {
  /** One call, one answer. */
  readonly nativePromise: (plugin: "Keys", method: "stop", options: object) => Promise<unknown>;
  /** One call that is answered again and again, or with `null` when it failed. */
  readonly nativeCallback: (
    plugin: "Keys",
    method: "listen",
    options: object,
    answer: (pressed: { readonly way: TurnWay } | null) => void,
  ) => void;
}

/**
 * Listens to the keyboard, to a page turner and to the volume keys. While a book is being listened to, the volume keys change the
 * volume all the same.
 *
 * @param bridge - `window.Capacitor`, which is there before the first script of the page.
 * @param keyboard - The body that hears the keys of the page.
 */
export function createAndroidKeys(bridge: KeysBridge, keyboard: KeysPort): KeysPort {
  // Each call of `listen` gets an object of its own, so one function that listens twice is also ended one at a time.
  const listeners = new Set<{ readonly onTurn: TurnKey }>();
  return {
    listen: (onTurn) => {
      const stopKeyboard = keyboard.listen(onTurn);
      const listener = { onTurn };
      listeners.add(listener);
      if (listeners.size === 1) {
        bridge.nativeCallback("Keys", "listen", {}, (pressed) => {
          if (pressed !== null) for (const each of listeners) each.onTurn(pressed.way);
        });
      }
      return () => {
        stopKeyboard();
        if (!listeners.delete(listener) || listeners.size > 0) return;
        bridge.nativePromise("Keys", "stop", {}).catch((cause: unknown) => {
          console.warn("The phone did not take the volume keys back:", cause);
        });
      };
    },
  };
}
