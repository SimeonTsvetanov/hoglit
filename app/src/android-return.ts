// The ways into an open book on Android. The page can end without the reader: its process has crashed, or Android has ended the app in
// the background; Kotlin then starts the page anew, and remembers what was open. And the widget has a button that goes on with the
// book. Kotlin's half: start/ReturnPlugin.kt.
import {
  findToContinue,
  followScreens,
  isScreenOpen,
  openScreen,
  reopenScreens,
} from "./shell/layers/index.ts";
import type { Registry } from "./shell/registry/index.ts";

/** The way to Kotlin that Capacitor puts into the page, as far as it is used here. */
export interface ReturnBridge {
  readonly nativePromise: (
    plugin: "Return",
    method: "last" | "keep",
    options: object,
  ) => Promise<unknown>;
  readonly nativeCallback: (
    plugin: "Return",
    method: "whenAsked",
    options: object,
    onAsked: () => void,
  ) => unknown;
}

/** Lets the app begin with the book when the reader has asked for it, and otherwise with the screens that were open. Before `showApp`. */
export async function returnToScreens(bridge: ReturnBridge, registry: Registry): Promise<void> {
  try {
    // because both halves are ours and are released together
    const { screens, isAsked } = (await bridge.nativePromise("Return", "last", {})) as {
      screens?: string | null;
      isAsked: boolean;
    };
    const book = isAsked ? await findToContinue(registry) : undefined;
    const kept = book === undefined ? screens : JSON.stringify([book]);
    if (kept) reopenScreens(kept);
  } catch (cause: unknown) {
    console.warn("The app begins with its first screen, and not with the last one:", cause);
  }
}

/** Remembers the open screens from now on, and opens the book whenever the reader asks for it. After `showApp`. */
export function followReader(bridge: ReturnBridge, registry: Registry): void {
  followScreens((screens) => {
    bridge.nativePromise("Return", "keep", { screens }).catch((cause: unknown) => {
      console.warn("Android did not hear which screens are open:", cause);
    });
  });
  const goOn = async (): Promise<void> => {
    const book = await findToContinue(registry);
    // An open book stays: the one that would come next is the one that was read last.
    if (book !== undefined && !isScreenOpen(book.name)) openScreen(book.name, book);
  };
  bridge.nativeCallback("Return", "whenAsked", {}, () => void goOn());
}
