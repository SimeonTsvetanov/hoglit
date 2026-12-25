// The notes, for a component.
import type { ModuleContext } from "@app/core/contracts";
import { useEffect, useSyncExternalStore } from "react";
import { notesOf, type NotesStore, type NotesView } from "./notes-store.ts";

/** Reads the notes anew for each place that shows some, and draws the component again when one changes. */
export function useNotes(context: ModuleContext): NotesView & { readonly store: NotesStore } {
  const store = notesOf(context);
  useEffect(() => {
    void store.reload();
  }, [store]);
  return { ...useSyncExternalStore(store.subscribe, store.current), store };
}
