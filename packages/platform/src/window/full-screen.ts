// The whole screen in a browser. An app from the home screen of Android has it from the start (`display` in the web manifest), and
// has nothing to choose; a tab gets it at a touch, until the reader leaves it.
import type { FullScreen } from "./port.ts";

/** Opens the choice, or nothing where the page has the whole screen already or can never have it, as on an iPhone. */
export function openWebFullScreen(): FullScreen | undefined {
  const isGiven = matchMedia("(display-mode: fullscreen)").matches && !document.fullscreenElement;
  if (isGiven || !document.fullscreenEnabled) return undefined;
  return {
    isOn: () => document.fullscreenElement !== null,
    subscribe: (onChange) => {
      document.addEventListener("fullscreenchange", onChange);
      return () => {
        document.removeEventListener("fullscreenchange", onChange);
      };
    },
    turn: async (isOn) => {
      try {
        if (isOn) await document.documentElement.requestFullscreen({ navigationUI: "hide" });
        else await document.exitFullscreen();
      } catch (cause: unknown) {
        console.warn("The browser did not change the full screen:", cause);
      }
    },
    isKept: false,
  };
}
