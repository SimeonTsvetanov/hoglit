// What stands around the page on Android: the clock and the battery above, the bar of gestures below. A browser reads their colour
// from the page (`theme-color`); in an Android app the page has to say it.
import { readHex, toneOf } from "@app/core/library";

/** The way to Kotlin that Capacitor puts into the page, as far as it is used here. */
export interface BarsBridge {
  readonly nativePromise: (plugin: string, method: string, options: object) => Promise<unknown>;
}

/** From here on, in percent, dark signs are read better than light ones. */
const LIGHT = 55;

/** Lets the bars and the signs on them go with the page, from now on. */
export function colourSystemBars(bridge: BarsBridge): void {
  const said = document.querySelector('meta[name="theme-color"]');
  if (said === null) return;
  const tell = (): void => {
    const colour = writeLong(said.getAttribute("content") ?? "");
    // "DARK" is what lies behind the signs.
    const style = toneOf(readHex(colour)).lightness < LIGHT ? "DARK" : "LIGHT";
    Promise.all([
      bridge.nativePromise("SystemBars", "setStyle", { style }),
      bridge.nativePromise("Bars", "paint", { colour }),
    ]).catch((cause: unknown) => {
      console.warn("The bars of the phone kept their colour:", cause);
    });
  };
  new MutationObserver(tell).observe(said, { attributeFilter: ["content"] });
  tell();
}

/** Writes `#abc` as `#aabbcc`: the build shortens a colour where it can, and Android knows only the long one. */
const writeLong = (colour: string): string =>
  colour.length === 4 ? colour.replace(/[\da-f]/gi, "$&$&") : colour;
