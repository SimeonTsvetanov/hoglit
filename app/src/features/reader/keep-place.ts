// Keeps the place of the reader on the device.
import type { Failure, Locator, ModuleContext } from "@app/core/contracts";
import { comparePlaces, PLACE } from "@app/core/locator";
import { saveChoice, storagePort } from "@app/platform/storage";

/** What the keeper has to know of the book. */
interface PlaceToKeep {
  readonly editionId: string;
  /** Where the book was opened. Nothing is kept until the reader leaves it: whoever only looks in has not begun to read. */
  readonly from: Locator;
  /** Hears whether the storage has refused the place, and when nothing is left to keep after all. */
  readonly onKept: (failure: Failure | undefined) => void;
}

/**
 * Creates the function that keeps a place, unless it is the one that was kept last.
 *
 * It writes at once and not after a pause: the app can be killed at any moment, and reopened it has to show the same
 * sentence. `position.changed` follows the writing, because whoever hears it reads the record. A damaged record makes room,
 * as for a choice: the new place is all that belongs in it.
 */
export function createPlaceKeeper(
  { bodyOf, send }: ModuleContext,
  { editionId, from, onKept }: PlaceToKeep,
): (place: Locator) => Promise<void> {
  const storage = bodyOf(storagePort);
  /** Where the book would open now. */
  let kept = from;
  /** The place that was handed to the storage last. It differs from `kept` only while that is under way. */
  let asked = from;
  let isRefused = false;
  return async (locator) => {
    if (comparePlaces(locator, asked) === 0) {
      // Back at the kept place: what was refused is not needed any more, and neither is the note about it.
      if (isRefused) onKept(undefined);
      isRefused = false;
      return;
    }
    asked = locator;
    const saved = await saveChoice(storage, {
      kind: PLACE,
      id: editionId,
      fields: () => ({ locator, movedAt: Date.now() }),
    });
    isRefused = !saved.ok;
    if (!saved.ok) {
      if (asked === locator) asked = kept; // so that the next occasion tries again
      onKept(saved.error);
      return;
    }
    kept = locator;
    send("position.changed", { editionId });
    onKept(undefined);
  };
}
