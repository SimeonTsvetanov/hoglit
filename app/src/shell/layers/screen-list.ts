// Finds the screens in the slots of modules, and says which of them can be open.
import type { LoadPart } from "@app/core/contracts";
import { type AppModule, type Registry, useRunningModules } from "../registry/index.ts";
import { isScreenName, type ScreenName } from "./feature.ts";
import { sortByLayer } from "./lay-out-screens.ts";
import { type OpenScreen, withoutRepeats } from "./open-screen.ts";

/**
 * The screens that are always there, from bottom to top. They lie below all others until one is opened over another
 * screen; closing it then only puts it back. The hedgehog's home joins them in wave 4.
 */
export const HOME_SCREENS: readonly ScreenName[] = ["main.shelf"];

/**
 * The home screen of the left page, where a hinge divides the window: the hedgehog's places stand left (docs/SPEC.md S-019).
 */
export const LEFT_HOME: ScreenName = "companion.home";

/** A screen and the module it belongs to. */
interface FoundScreen {
  readonly of: AppModule;
  readonly load: LoadPart;
}

/** Finds a screen by its name: the first module in list order that has it, or `undefined`. */
export function findScreen(
  name: ScreenName,
  modules: readonly AppModule[],
): FoundScreen | undefined {
  if (!isScreenName(name)) return undefined; // because the type lets a "/" pass, and that would break the address
  for (const module of modules) {
    const load = "slots" in module ? module.slots[name] : undefined;
    if (load !== undefined) return { of: module, load };
  }
  return undefined;
}

/**
 * Lists the screens of the given modules, in list order.
 *
 * @example
 * for (const screen of listScreens(MODULES)) test(`${screen} is not cut`, …);
 */
export function listScreens(modules: readonly AppModule[]): readonly ScreenName[] {
  return modules.flatMap((module) =>
    "slots" in module ? Object.keys(module.slots).filter(isScreenName) : [],
  );
}

/**
 * Tells whether a screen can be opened now: its module is in this build and on. The component draws again when that
 * changes.
 *
 * @example
 * const hasSettings = useHasScreen("main.settings");
 * return hasSettings && <Button onClick={() => { openScreen("main.settings"); }}>{say("settings")}</Button>;
 */
export function useHasScreen(name: ScreenName): boolean {
  return findScreen(name, useRunningModules()) !== undefined;
}

/** Keeps the screens that can be drawn, each once, and orders them by layer. A name that no module has is reported. */
export function tidyScreens(
  screens: readonly OpenScreen[],
  registry: Pick<Registry, "modules" | "running">,
): readonly OpenScreen[] {
  const isThere = (name: ScreenName): boolean => findScreen(name, registry.running()) !== undefined;
  const unknown = screens.filter(({ name }) => findScreen(name, registry.modules) === undefined);
  if (unknown.length > 0) {
    // Not said of a module that is off: that is the reader's choice or ours, and no mistake.
    console.error(
      `No module of this build has the screen ${unknown.map(({ name }) => name).join(", ")}, so it does not open. ` +
        "Correct the name where the app opens it, or in the slots of its module: after the layer it may have only " +
        "letters, digits and hyphens. An address written by hand can hold any name.",
    );
  }
  const sorted = sortByLayer(withoutRepeats(screens).filter(({ name }) => isThere(name)));
  // The upper home screen, with nothing below it but home, lies where it always lies. Counted as open, it would take a
  // Back that closes nothing.
  const home = HOME_SCREENS.findLast(isThere);
  return sorted[0]?.name === home ? sorted.slice(1) : sorted;
}
