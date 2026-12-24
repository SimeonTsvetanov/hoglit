// Writes the pair of colours that the reader has just made. Only the picker needs it.
import type { ModuleContext, Result } from "@app/core/contracts";
import { idOfPair, OWN_PAGE_COLOURS, type OwnPageColours } from "@app/core/library";
import { storagePort } from "@app/platform/storage";
import { shownPair, showPair } from "./own-pair.ts";

/** Shows a pair at once and keeps it in the place of the one before. */
export async function keepOwnPair(
  { bodyOf }: ModuleContext,
  pair: OwnPageColours,
): Promise<Result<void>> {
  const id = idOfPair(pair);
  showPair(id);
  const storage = bodyOf(storagePort);
  const kept = await storage.change(OWN_PAGE_COLOURS, id, () => pair);
  if (!kept.ok) return kept;
  const list = await storage.list(OWN_PAGE_COLOURS);
  if (!list.ok) return list;
  for (const old of list.value.records) {
    // Not the one that is shown now: a second change may have come meanwhile.
    if (old.id !== id && old.id !== shownPair()) await storage.remove(OWN_PAGE_COLOURS, old.id);
  }
  return kept;
}
