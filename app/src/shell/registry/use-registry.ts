// How a component reaches the registry.
import { type Context, createContext, use, useSyncExternalStore } from "react";
import type { AppModule } from "./app-module.ts";
import type { Registry } from "./registry.ts";

/** Holds the registry of the started app. `showApp` fills it, once: the registry itself never changes, only its switches. */
export const RegistryContext: Context<Registry | undefined> = createContext<Registry | undefined>(
  undefined,
);

/** Returns the registry. To learn which modules are on, ask {@link useRunningModules}: this does not draw again. */
export function useRegistry(): Registry {
  const registry = use(RegistryContext);
  if (registry === undefined) {
    throw new Error(
      "A component asked for the registry and there is none around it. Draw it inside <RegistryContext value={registry}>, " +
        "as show-app.tsx does for the whole app.",
    );
  }
  return registry;
}

/**
 * Returns the modules that are on, in list order. The component draws again when a switch moves.
 *
 * @example
 * const hasNotes = useRunningModules().some(({ id }) => id === "feature.notes");
 */
export function useRunningModules(): readonly AppModule[] {
  const { subscribe, running } = useRegistry();
  return useSyncExternalStore(subscribe, running);
}
