// The registry: holds the modules of this build together. It reads their manifests and never imports a module.
import type { BoundBody, ModuleContext, ModuleId, Result, SwitchName } from "@app/core/contracts";
import { createEventBus } from "../events/index.ts";
import type { AppModule } from "./app-module.ts";
import { checkModuleList } from "./check-module-list.ts";
import { createContexts } from "./contexts.ts";
import { createLiveSwitches } from "./live-switches.ts";
import { createOpenerFinder } from "./openers.ts";
import type { SwitchStates } from "./switches.ts";

/**
 * The modules of this build and which of them are on.
 *
 * Slots, settings sections and listeners are read only from `running()`, so a module that is off is absent everywhere.
 */
export interface Registry {
  /** Every module of this build, on or off, in list order. */
  readonly modules: readonly AppModule[];
  /** Returns the modules that are on. It is the same array until a switch moves, as React's `useSyncExternalStore` asks. */
  readonly running: () => readonly AppModule[];
  /** Returns the switch that keeps a module off, or `undefined` when it is on. */
  readonly offBy: (id: ModuleId) => SwitchName | undefined;
  /** Moves the reader's own switch: acts at once, then saves. Rejects for a module without a personal switch. */
  readonly setPersonal: (id: ModuleId, isOn: boolean) => Promise<Result<void>>;
  /** Calls back after a switch has moved. Returns the function that ends it. */
  readonly subscribe: (onChange: () => void) => () => void;
  /**
   * Returns the context of a module, for its screen parts: the same object each time.
   *
   * Throws for a module that is not in this build, and for a core rule, which needs no context.
   */
  readonly contextOf: (id: ModuleId) => ModuleContext;
}

/** What a registry starts with: the module list, the bodies and where the switches stand. */
export interface RegistryOptions extends SwitchStates {
  readonly modules: readonly AppModule[];
  readonly bodies: readonly BoundBody[];
  /** Keeps the reader's switch for the next start. */
  readonly savePersonal: (id: ModuleId, isOn: boolean) => Promise<Result<void>>;
}

/**
 * Checks the list, connects the listeners and returns the registry, which lives as long as the page.
 *
 * @throws Error, except in a published build, that names the module when an id is in the list twice, a needed platform, engine or shell module is
 * missing, a module needs an engine that opens a book format, a needed port has no body, a dormant module has no release
 * switch, or a Pro module can never be switched off.
 */
export function startRegistry(options: RegistryOptions): Registry {
  // The list is the same for every reader, and the tests start it. So the published app does not carry the check.
  if (!import.meta.env.PROD) checkModuleList(options);
  const switches = createLiveSwitches(options);
  // The contexts send through the bus and the bus hands out contexts, so one of the two is named before it exists.
  const contextOf = createContexts({
    modules: options.modules,
    bodies: options.bodies,
    send: (name, payload) => {
      send(name, payload);
    },
    openerOf: createOpenerFinder({ modules: options.modules, offBy: switches.offBy }),
  });
  const send = createEventBus({ running: switches.running, contextOf });
  return { modules: options.modules, contextOf, ...switches };
}
