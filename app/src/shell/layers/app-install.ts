// How the app comes to the home screen. Chromium says when it can do it itself, and only to a page that listens from the first
// moment; in every other browser the reader does it by hand.
import { createSubscribers } from "@app/core/contracts";
import { useSyncExternalStore } from "react";

/**
 * - `none`: nothing to install, because the app came out of a store.
 * - `offered`: the browser installs it at our word.
 * - `byHand`: the reader finds it in the menu of the browser.
 * - `installed`: it runs from its icon, or was installed a moment ago.
 */
export type InstallWay = "none" | "offered" | "byHand" | "installed";

/** What Chromium sends when it can install the app. TypeScript does not know it, because no standard has it. */
interface InstallOffer extends Event {
  readonly prompt: () => Promise<unknown>;
}

let way: InstallWay = "none";
let offer: InstallOffer | undefined;
const subscribers = createSubscribers((cause) => {
  console.error("A function that follows the way to install the app failed. Repair it:", cause);
});

function become(next: InstallWay): void {
  way = next;
  subscribers.callAll();
}

/**
 * Listens for the offer of the browser. Called once, by the composition root of the web app, before anything is waited for: the
 * offer comes soon after the page and only once.
 *
 * @param isInstalled - Whether the app runs from its icon already.
 */
export function followInstall(isInstalled: () => boolean): void {
  become(isInstalled() ? "installed" : "byHand");
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // so that the browser shows no bar of its own: the app asks when it is time to
    offer = event as InstallOffer;
    become("offered");
  });
  window.addEventListener("appinstalled", () => {
    offer = undefined;
    become("installed");
  });
}

/** Lets the browser ask the reader. Its offer is good for one question: after a no the way is `byHand` until it offers again. */
export async function askToInstall(): Promise<void> {
  const asked = offer;
  if (!asked) return;
  offer = undefined;
  try {
    await asked.prompt();
  } catch {
    // The browser took its offer back. The steps by hand still lead there.
  }
  if (way === "offered") become("byHand");
}

/** Returns the way now. The component draws again when it changes. */
export function useInstallWay(): InstallWay {
  return useSyncExternalStore(subscribers.add, () => way);
}
