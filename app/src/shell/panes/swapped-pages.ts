// Which side the two pages of a large window stand on: as usual, or the other way round for a reader who asks for it.
import * as z from "zod/mini";
import {
  createSubscribers,
  defineRecord,
  type ModuleContext,
  type RecordKind,
  type Result,
} from "@app/core/contracts";
import { saveChoice, storagePort } from "@app/platform/storage";
import { useSyncExternalStore } from "react";

/** The kind `swappedPages`: one record, `app`, once the reader has chosen a side. */
export const SWAPPED_PAGES: RecordKind<{ readonly isSwapped: boolean }> = defineRecord({
  name: "swappedPages",
  version: 15,
  fields: { isSwapped: z.boolean() },
});

const ID = "app";
let isSwapped = false;
const subscribers = createSubscribers((cause) => {
  console.error("A function that follows the sides of the pages failed. Repair it:", cause);
});

function show(next: boolean): void {
  if (next === isSwapped) return;
  isSwapped = next;
  subscribers.callAll();
}

/**
 * Reads which side was chosen. Before the first drawing, so that no page changes its side under the reader's eyes. What cannot
 * be read counts as never chosen.
 *
 * @param context - The context of `shell.panes`.
 */
export async function readSides({ bodyOf }: ModuleContext): Promise<void> {
  const kept = await bodyOf(storagePort).read(SWAPPED_PAGES, ID);
  show(kept.ok && kept.value?.isSwapped === true);
}

/** Tells whether the two pages have changed their sides. The component draws again when they do. */
export const useIsSwapped = (): boolean => useSyncExternalStore(subscribers.add, () => isSwapped);

/**
 * Changes the sides at once, and keeps that for the next start.
 *
 * @param context - The context of `shell.panes`.
 */
export function swapPages({ bodyOf }: ModuleContext, next: boolean): Promise<Result<void>> {
  show(next);
  return saveChoice(bodyOf(storagePort), {
    kind: SWAPPED_PAGES,
    id: ID,
    fields: () => ({ isSwapped }),
  });
}
