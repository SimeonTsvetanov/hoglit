// The hedgehog of the storage, for a component.
import type { ModuleContext } from "@app/core/contracts";
import { localTimeOf } from "@app/core/sessions";
import { storagePort } from "@app/platform/storage";
import { useEffect, useState, useSyncExternalStore } from "react";
import { readMoment } from "../../shell/daylight/index.ts";
import { type CompanionView, createCompanionStore } from "./companion-store.ts";
import { followChanges } from "./tell-companions.ts";

/** Reads the hedgehog and draws the component again when somebody has read, or has given it another name. */
export function useCompanion(context: ModuleContext): CompanionView {
  const [store] = useState(() =>
    createCompanionStore({
      storage: context.bodyOf(storagePort),
      today: () => localTimeOf(readMoment()).day,
    }),
  );
  useEffect(() => {
    // First listen, then read: what changes in between is otherwise lost.
    const end = followChanges(store.reload);
    void store.reload();
    // An app that was left open over night comes back to another "today".
    const reloadInSight = (): void => {
      if (document.visibilityState === "visible") void store.reload();
    };
    document.addEventListener("visibilitychange", reloadInSight);
    return () => {
      end();
      document.removeEventListener("visibilitychange", reloadInSight);
    };
  }, [store]);
  return useSyncExternalStore(store.subscribe, store.current);
}
