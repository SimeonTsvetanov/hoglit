// Finds the screens in the slots of modules.
import type { LoadPart } from "@app/core/contracts";
import { type AppModule, useRunningModules } from "../registry/index.ts";
import { isScreenName, type ScreenName } from "./feature.ts";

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
