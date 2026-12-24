// One step of the storage that also tells what it found. The answer comes from inside the step, so two windows that change
// one record at the same moment never both hear that they were the first.
import type { RecordKind, Result, Stored } from "@app/core/contracts";
import type { StoragePort } from "@app/platform/storage";

/**
 * Changes a record like `StoragePort.change`, and answers with the record as it was before: `undefined` when there was none.
 */
export async function changeRecord<Fields>(
  storage: StoragePort,
  kind: RecordKind<Fields>,
  id: string,
  next: (before: Stored<Fields> | undefined) => NoInfer<Fields>,
): Promise<Result<Stored<Fields> | undefined>> {
  let found: Stored<Fields> | undefined;
  const changed = await storage.change(kind, id, (before) => {
    found = before;
    return next(before);
  });
  return changed.ok ? { ok: true, value: found } : changed;
}
