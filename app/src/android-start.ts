// The start on Android. Until the page is drawn, Android shows the rolled-up hedgehog, and the page begins with the same: here it says that
// it is there. Android also wants to know the look beforehand, for the colour of the next start.
import type { BarsBridge } from "./android-bars.ts";

/** How much of its picture the hedgehog is wide: 284 of 304 parts, in hedgehog-curled.svg. */
const BALL_PART = 284 / 304;

/** Goes over from what Android shows to the page, and keeps the look for the next start, from now on. */
export function followStart(bridge: BarsBridge): void {
  const tell = (method: string, options: object): void => {
    bridge.nativePromise("Start", method, options).catch((cause: unknown) => {
      console.warn("Android did not hear how the app starts:", cause);
    });
  };
  void drawStart().then((ball) => {
    tell("shown", { ball });
  });
  const page = document.documentElement;
  const keepLook = (): void => {
    tell("keepLook", { look: page.dataset["look"] });
  };
  new MutationObserver(keepLook).observe(page, { attributeFilter: ["data-look"] });
  keepLook();
}

/** Waits until the hedgehog can be drawn, and returns how wide it is, in CSS pixels. 0: the page begins without one. */
async function drawStart(): Promise<number> {
  const picture = document.querySelector<HTMLImageElement>("img.start-ball");
  if (picture === null) return 0;
  try {
    await picture.decode();
  } catch {
    return 0; // the page is there all the same
  }
  return picture.offsetWidth * BALL_PART;
}
