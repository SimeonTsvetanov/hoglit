// The body for the Android app: the window of the web view, and the bars of the phone, which only Kotlin can hide:
// android/app/src/main/java/com/hoglit/app/bars.
import { createSubscribers } from "@app/core/contracts";
import type { FullScreen, WindowPort } from "./port.ts";

/** How a page calls Kotlin: what Capacitor puts into it, as far as it is used here. */
export interface WindowBridge {
  readonly nativePromise: (
    plugin: "Bars",
    method: "readFullScreen" | "turnFullScreen",
    options: object,
  ) => Promise<unknown>;
}

/**
 * Tells the shape as `page` does. The whole screen is on until the reader turns it off, and Kotlin keeps the choice: the bars are
 * hidden before there is a page.
 *
 * @param bridge - `window.Capacitor`, which is there before the first script of the page.
 * @param page - The body that reads the window of the page.
 */
export function createAndroidWindow(bridge: WindowBridge, page: WindowPort): WindowPort {
  return { ...page, openFullScreen: () => openFullScreen(bridge) };
}

async function openFullScreen(bridge: WindowBridge): Promise<FullScreen> {
  const subscribers = createSubscribers((cause) => {
    console.error("A function that follows the full screen failed. Repair it:", cause);
  });
  let { isOn } = (await bridge.nativePromise("Bars", "readFullScreen", {})) as {
    readonly isOn: boolean; // the answer of BarsPlugin.kt
  };
  return {
    isOn: () => isOn,
    subscribe: subscribers.add,
    turn: async (next) => {
      try {
        await bridge.nativePromise("Bars", "turnFullScreen", { isOn: next });
        isOn = next;
        subscribers.callAll();
      } catch (cause: unknown) {
        console.warn("The bars of the phone stayed as they were:", cause);
      }
    },
    isKept: true,
  };
}
