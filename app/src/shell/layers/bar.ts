// Whether something wants to be shown below the screens while the reader looks around. What it shows, the module with the slot
// `app.bar` knows; where it stands, and on which screens, `ui/bottom-bar.tsx`.
import { createSubscribers } from "@app/core/contracts";
import { useSyncExternalStore } from "react";
import { type AppModule, useRunningModules } from "../registry/index.ts";
import { useOpenScreens } from "./address.ts";
import { type LoadComponent, needsBook, type ScreenName } from "./feature.ts";

const subscribers = createSubscribers((cause) => {
  console.error("A function given to subscribe of the bar failed. Repair it:", cause);
});
let isAskedFor = false;

/**
 * Asks for the bar at the lower edge, or takes it away again. The screens make room for it; over a book it hides.
 *
 * @example
 * showBar(true); // a recording is open now
 */
export function showBar(isShown: boolean): void {
  if (isShown === isAskedFor) return;
  isAskedFor = isShown;
  subscribers.callAll();
}

/** The part that a module has for the bar. */
export interface BarPart {
  readonly of: AppModule;
  readonly load: LoadComponent;
}

function findBar(modules: readonly AppModule[]): BarPart | undefined {
  for (const of of modules) {
    const load = "slots" in of ? of.slots["app.bar"] : undefined;
    if (load !== undefined) return { of, load: load as LoadComponent }; // because `Feature` has checked the slot
  }
  return undefined;
}

/** Tells whether this app can show a bar at all: without one, nothing may go on that only the bar could stop. */
export function useHasBar(): boolean {
  return findBar(useRunningModules()) !== undefined;
}

/** Returns the bar that is asked for now, or nothing. */
export function useBar(): BarPart | undefined {
  const isAsked = useSyncExternalStore(subscribers.add, () => isAskedFor);
  const bar = findBar(useRunningModules());
  return isAsked ? bar : undefined;
}

/** Returns the id of the book that a screen shows, or nothing while that is not open. For what lies below it. */
export function useBookOn(name: ScreenName): string | undefined {
  return useOpenScreens().screens.find((screen) => screen.name === name)?.bookId;
}

/** Returns the screen of the book that is open, over which the bar hides, or nothing. For the module of the bar. */
export function useBookOverBar(): ScreenName | undefined {
  return useOpenScreens().screens.find(({ name }) => needsBook(name))?.name;
}
