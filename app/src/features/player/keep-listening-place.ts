// Keeps the place of the listener on the device.
import type { Failure, Locator, ModuleContext } from "@app/core/contracts";
import { comparePlaces, PLACE } from "@app/core/locator";
import { saveChoice, storagePort } from "@app/platform/storage";

/** What the keeper has to know of the recording. */
interface PlaceToKeep {
  readonly editionId: string;
  /** Hears whether the storage has refused the place. */
  readonly onKept: (failure: Failure | undefined) => void;
}

/**
 * Creates the function that keeps a place, unless it was kept last. `position.changed` follows the writing, because whoever
 * hears it reads the record.
 */
export function createPlaceKeeper(
  { bodyOf, send }: ModuleContext,
  { editionId, onKept }: PlaceToKeep,
): (locator: Locator) => void {
  const storage = bodyOf(storagePort);
  let last: Locator | undefined;
  const keep = async (locator: Locator): Promise<void> => {
    const fields = () => ({ locator, movedAt: Date.now() });
    const saved = await saveChoice(storage, { kind: PLACE, id: editionId, fields });
    onKept(saved.ok ? undefined : saved.error);
    if (saved.ok) send("position.changed", { editionId });
    else if (last === locator) last = undefined; // so that the next occasion tries again
  };
  return (locator) => {
    if (last !== undefined && comparePlaces(locator, last) === 0) return;
    last = locator;
    void keep(locator);
  };
}
