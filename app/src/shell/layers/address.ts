// Opens and closes screens for the whole app. A page has one address, so there is one list of open screens, and these are
// plain functions that any button can call.
import { useSyncExternalStore } from "react";
import type { Registry } from "../registry/index.ts";
import type { ChooseOpening, ScreenName } from "./feature.ts";
import { sortByLayer } from "./lay-out-screens.ts";
import {
  createScreenHistory,
  namesInAddress,
  type OpenScreens,
  type ScreenHistory,
} from "./screen-history.ts";
import { findScreen } from "./screen-list.ts";

/**
 * The screens that are always there, from bottom to top. They lie below all others until one is opened over another
 * screen; closing it then only puts it back. The hedgehog's home joins them in wave 1.
 */
export const HOME_SCREENS: readonly ScreenName[] = ["main.shelf"];

/** The open screens of the app. They exist from `openFirstScreen` on, which comes before the first drawing. */
let screenHistory: ScreenHistory | undefined;

/** Returns them, or says what was forgotten. */
function startedHistory(): ScreenHistory {
  if (screenHistory === undefined) {
    throw new Error("No screen can open yet: call openFirstScreen, and wait for it, before this.");
  }
  return screenHistory;
}

/**
 * Opens a screen on top of its layer. One that is open already comes to the top of it.
 *
 * Nothing happens when the module of the screen is off: ask {@link useHasScreen} before you offer the button.
 *
 * @example
 * // From a menu to a screen: close your own, then open the other. Back then leads past the menu.
 * closeScreen("sheet.menu");
 * openScreen("main.settings");
 */
export function openScreen(name: ScreenName): void {
  startedHistory().open(name);
}

/** Closes a screen, wherever it lies. Back does the same to the top one. Nothing happens when it is not open. */
export function closeScreen(name: ScreenName): void {
  startedHistory().close(name);
}

/** Returns the open screens. The component draws again when one opens or closes. */
export function useOpenScreens(): OpenScreens {
  const { subscribe, current } = startedHistory();
  return useSyncExternalStore(subscribe, current);
}

/**
 * Opens what the address names, else the screen a module asks for, else only the home screens. An address whose screens
 * are all gone or off counts as none: a new reader who follows an old link still gets the first run.
 *
 * Called once, before the first drawing, so that no other screen is seen first.
 */
export async function openFirstScreen(registry: Registry): Promise<void> {
  const named = namesInAddress(window.location.hash);
  const canOpen = named.some((name) => findScreen(name, registry.running()) !== undefined);
  screenHistory = createScreenHistory({
    browser: window,
    // The names stay in either case, so that `tidy` can report the ones that no module has.
    first: canOpen ? named : [...named, ...(await askForOpening(registry))],
    tidy: (names) => tidy(names, registry),
  });
  // A module that the reader turns off takes its open screens along.
  registry.subscribe(screenHistory.tidyUp);
}

/** Keeps the screens that can be drawn, and orders them by layer. */
function tidy(names: readonly ScreenName[], registry: Registry): readonly ScreenName[] {
  const isThere = (name: ScreenName): boolean => findScreen(name, registry.running()) !== undefined;
  const unknown = names.filter((name) => findScreen(name, registry.modules) === undefined);
  if (unknown.length > 0) {
    // Not said of a module that is off: that is the reader's choice or ours, and no mistake.
    console.error(
      `No module of this build has the screen ${unknown.join(", ")}, so it does not open. ` +
        "Correct the name where the app opens it, or in the slots of its module: after the layer it may have only " +
        "letters, digits and hyphens. An address written by hand can hold any name.",
    );
  }
  const sorted = sortByLayer([...new Set(names)].filter(isThere));
  // The upper home screen, with nothing below it but home, lies where it always lies. Counted as open, it would take a
  // Back that closes nothing.
  const home = HOME_SCREENS.findLast(isThere);
  return sorted[0] === home ? sorted.slice(1) : sorted;
}

/** Asks each module in list order; the first answer counts. */
async function askForOpening(registry: Registry): Promise<readonly ScreenName[]> {
  for (const module of registry.running()) {
    const load = "slots" in module ? module.slots["app.opening"] : undefined;
    if (load === undefined) continue;
    try {
      const chooseOpening = (await load()) as ChooseOpening; // because `Feature` has checked the slot
      const name = await chooseOpening(registry.contextOf(module.id));
      if (name !== undefined) return [name];
    } catch (cause: unknown) {
      // Not told to the reader: the home screens are a good place to start, and nothing of theirs is lost.
      console.error(
        `${module.id} failed to say which screen comes first, so the app opens without its answer. ` +
          'The cause follows; repair the function in its slot "app.opening".',
        cause,
      );
    }
  }
  return [];
}
