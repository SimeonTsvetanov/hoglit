// The way back into the open book on Android, where the page can end without the reader: its process has crashed, or Android has ended
// the app in the background. Kotlin starts the page anew, and remembers what was open: start/ReturnPlugin.kt.
import { followScreens, reopenScreens } from "./shell/layers/index.ts";

/** The way to Kotlin that Capacitor puts into the page, as far as it is used here. */
export interface ReturnBridge {
  readonly nativePromise: (
    plugin: "Return",
    method: "last" | "keep",
    options: object,
  ) => Promise<unknown>;
}

/** Lets the app begin with the screens that were open. Before `showApp`. */
export async function returnToScreens(bridge: ReturnBridge): Promise<void> {
  try {
    // because both halves are ours and are released together
    const { screens } = (await bridge.nativePromise("Return", "last", {})) as {
      screens?: string | null;
    };
    if (screens) reopenScreens(screens);
  } catch (cause: unknown) {
    console.warn("The app begins with its first screen, and not with the last one:", cause);
  }
}

/** Remembers the open screens from now on. After `showApp`. */
export function rememberScreens(bridge: ReturnBridge): void {
  followScreens((screens) => {
    bridge.nativePromise("Return", "keep", { screens }).catch((cause: unknown) => {
      console.warn("Android did not hear which screens are open:", cause);
    });
  });
}
