// The shelf of the storage, for a component.
import type { ModuleContext } from "@app/core/contracts";
import { storagePort } from "@app/platform/storage";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createShelfStore, followChanges, type ShelfView } from "./shelf-store.ts";

/** Reads the shelf and draws the component again whenever a book comes, moves or is finished. */
export function useShelf(context: ModuleContext): ShelfView {
  const [store] = useState(() => createShelfStore(context.bodyOf(storagePort)));
  useEffect(() => {
    // First listen, then read: what changes in between is otherwise lost.
    const end = followChanges(store);
    void store.reload();
    return end;
  }, [store]);
  return useSyncExternalStore(store.subscribe, store.current);
}
