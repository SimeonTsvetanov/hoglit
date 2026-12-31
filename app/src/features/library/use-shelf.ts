// The shelf of the storage, for a component.
import type { ModuleContext } from "@app/core/contracts";
import { storagePort } from "@app/platform/storage";
import { useEffect, useState, useSyncExternalStore } from "react";
import { type FilledShelf, findBook, type ShelfBook } from "./arrange-shelf.ts";
import { createShelfStore, findDrawnShelf, followChanges, type ShelfView } from "./shelf-store.ts";

/**
 * Reads the shelf and draws the component again whenever a book comes, moves or is finished. What lies over a drawn shelf
 * shares it, and has the books with its first drawing.
 */
export function useShelf(context: ModuleContext): ShelfView {
  const [store] = useState(() => findDrawnShelf() ?? createShelfStore(context.bodyOf(storagePort)));
  useEffect(() => {
    // First listen, then read: what changes in between is otherwise lost.
    const end = followChanges(store);
    if (store.current().state === "reading") void store.reload();
    return end;
  }, [store]);
  return useSyncExternalStore(store.subscribe, store.current);
}

/** Returns one book of the shelf; `undefined` when it does not stand there, and `"reading"` for the moment before. */
export function useShelfBook(
  context: ModuleContext,
  bookId: string | undefined,
): ShelfBook | "reading" | undefined {
  const view = useShelf(context);
  if (bookId === undefined || view.state === "unreadable") return undefined;
  if (view.state === "reading") return "reading";
  return findBook(view.shelf, bookId);
}

/** Returns the shelves that the reader has made. `undefined` while they are read, and when the storage gives nothing. */
export function useOwnShelves(context: ModuleContext): readonly FilledShelf[] | undefined {
  const view = useShelf(context);
  return view.state === "read" ? view.shelf.ownShelves : undefined;
}
