// The signs of the phone above and below the app, the clock and the battery: dark ones on a light look, light ones on a dark.
// A browser reads that from the page (`theme-color`); in an Android app the page has to say it.
import { followLook } from "./shell/look/index.ts";

/** What Capacitor puts into the page, as far as it is used here. */
interface CapacitorBridge {
  readonly nativePromise: (plugin: string, method: string, options: object) => Promise<unknown>;
}

/** Lets the signs go with the look, from now on. In a page without Capacitor it does nothing. */
export function colourSystemBars(): void {
  const { Capacitor: bridge } = window as { readonly Capacitor?: CapacitorBridge };
  if (bridge === undefined) return;
  const tell = (): void => {
    // "DARK" is what lies behind the signs.
    const style = document.documentElement.dataset["look"] === "dusk" ? "DARK" : "LIGHT";
    bridge.nativePromise("SystemBars", "setStyle", { style }).catch((cause: unknown) => {
      console.warn("The signs of the phone kept their colour:", cause);
    });
  };
  followLook(tell);
  tell();
}
