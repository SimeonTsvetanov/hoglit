// What all composition roots share. A root only chooses the bodies, so this file imports none.
import type { BoundBody, Failure, ModuleId, Result } from "@app/core/contracts";
import { type StoragePort, storagePort } from "@app/platform/storage";
import { DORMANT, MODULES } from "./modules.ts";
import { PERSONAL_SWITCH, type Registry, startRegistry } from "./shell/registry/index.ts";

/** The body of every port. A root that leaves one out does not compile. */
export interface AppBodies {
  readonly storage: StoragePort;
}

/** A started app. */
export interface StartedApp {
  readonly registry: Registry;
  /** What could not be read. The first screen tells the reader. */
  readonly failures: readonly Failure[];
}

/**
 * Binds the bodies to their ports, reads the personal switches and starts the registry with `MODULES`.
 *
 * A personal switch that cannot be read counts as on and joins `failures`: it never stops anyone from reading a book.
 *
 * @throws An error, as a rejection, when the module list is wrong. That is a bug, and its message names the repair.
 */
export async function startApp(bodies: AppBodies): Promise<StartedApp> {
  // A record and not a list: the compiler then asks for a line here as soon as `AppBodies` gains a port.
  const boundBodies: Readonly<Record<keyof AppBodies, BoundBody>> = {
    storage: storagePort.bind(bodies.storage),
  };
  const { personalOff, failures } = await readPersonalSwitches(bodies.storage);
  const registry = startRegistry({
    modules: MODULES,
    bodies: Object.values(boundBodies),
    dormant: DORMANT,
    // Nothing can be bought before wave 6.
    hasPro: false,
    personalOff,
    savePersonal: (id, isOn) => savePersonalSwitch(bodies.storage, id, isOn),
  });
  return { registry, failures };
}

/** Finds the modules that the reader has turned off, and what could not be read on the way. */
async function readPersonalSwitches(
  storage: StoragePort,
): Promise<{ readonly personalOff: ReadonlySet<string>; readonly failures: readonly Failure[] }> {
  const switches = await storage.list(PERSONAL_SWITCH);
  if (!switches.ok) return { personalOff: new Set(), failures: [switches.error] };
  const { records, unread } = switches.value;
  return {
    personalOff: new Set(records.filter(({ isOn }) => !isOn).map(({ id }) => id)),
    failures: unread.map(({ error }) => error),
  };
}

/** Keeps the reader's switch for the next start. */
async function savePersonalSwitch(
  storage: StoragePort,
  id: ModuleId,
  isOn: boolean,
): Promise<Result<void>> {
  const save = () => storage.change(PERSONAL_SWITCH, id, () => ({ isOn }));
  const saved = await save();
  if (saved.ok || saved.error.code !== "RECORD_DAMAGED") return saved;
  // The storage writes nothing over a record it cannot read. A damaged one makes room: the one value this version knows
  // is what the reader has just given again. A newer one is sound and can hold more than this version knows, so it
  // stays, and the reader hears that the choice was not saved.
  const removed = await storage.remove(PERSONAL_SWITCH, id);
  return removed.ok ? save() : removed;
}
