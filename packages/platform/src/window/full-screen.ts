// The whole screen in a browser. An app from the home screen of Android has it from the start (`display` in the web manifest), and
// has nothing to choose; a tab gets it at a touch.
//
// Chrome on Android takes the first Back for itself and leaves the whole screen with it, before any page goes back
// (`BackPressHandler.Type` of Chromium: FULLSCREEN stands above TAB_HISTORY). No page can prevent that. So on a device for
// fingers the choice of the reader stays, and the next touch brings the whole screen back.
import { createSubscribers } from "@app/core/contracts";
import type { FullScreen } from "./port.ts";

/** How often a page that has lost the whole screen looks whether it was touched: a finger notices no delay. */
const LOOK_EVERY_MS = 250;

/** Opens the choice, or nothing where the page has the whole screen already or can never have it, as on an iPhone. */
export function openWebFullScreen(): FullScreen | undefined {
  const isGiven = matchMedia("(display-mode: fullscreen)").matches && !document.fullscreenElement;
  if (isGiven || !document.fullscreenEnabled) return undefined;
  const subscribers = createSubscribers((cause) => {
    console.error("A function that follows the full screen failed. Repair it:", cause);
  });
  let isWanted = document.fullscreenElement !== null;
  const { wait, stop } = createTouchWait(ask);

  function want(next: boolean): void {
    if (next === isWanted) return;
    isWanted = next;
    subscribers.callAll();
  }

  async function ask(): Promise<void> {
    try {
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
      want(true);
    } catch (cause: unknown) {
      console.warn("The browser did not give the full screen:", cause);
      if (isWanted) wait();
    }
  }

  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement) {
      stop();
      want(true);
    } else if (isWanted && isForFingers()) wait();
    else want(false);
  });

  return {
    isOn: () => isWanted,
    subscribe: subscribers.add,
    turn: async (isOn) => {
      if (isOn) {
        await ask();
        return;
      }
      stop();
      want(false);
      if (document.fullscreenElement) await document.exitFullscreen();
    },
    isKept: false,
  };
}

/** At a computer, Escape and "F11" leave the whole screen, and whoever presses them means it. */
const isForFingers = (): boolean => matchMedia("(pointer: coarse)").matches;

/**
 * Waits for the next touch of the page. A browser gives the whole screen only then. The text of a book is a document of its own,
 * whose touches do not come here, so this asks the browser, which counts them all (`navigator.userActivation`).
 */
function createTouchWait(onTouch: () => Promise<void>): {
  readonly wait: () => void;
  readonly stop: () => void;
} {
  let timer: number | undefined;
  const stop = (): void => {
    window.clearInterval(timer);
  };
  return {
    stop,
    wait: () => {
      stop();
      // A touch counts for some seconds. The one before the whole screen was left must be over, or Back would seem to do nothing.
      let isOver = !navigator.userActivation.isActive;
      timer = window.setInterval(() => {
        const { isActive } = navigator.userActivation;
        if (!isActive) isOver = true;
        if (!isOver || !isActive || document.hidden) return;
        stop();
        void onTouch();
      }, LOOK_EVERY_MS);
    },
  };
}
