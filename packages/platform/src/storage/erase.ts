// How facts are deleted: `erase` of the second port.
import type { Result, StoredRecord } from "@app/core/contracts";
import type { StorageDevice } from "./device.ts";
import type { Erasure, StorageView } from "./eraser-port.ts";
import { keyOf, keyPrefixOf } from "./keys.ts";
import { assertFitsSteps, assertKeeps } from "./kind-rules.ts";
import type { StorageStep } from "./step.ts";
import { makeRecord, openAll, openIfKept } from "./stored-record.ts";
import { writeInOneStep } from "./write-in-one-step.ts";

/** Does what {@link EraserPort.erase} promises. */
export async function erase<Fields>(
  { device, steps }: { readonly device: StorageDevice; readonly steps: readonly StorageStep[] },
  choose: (kept: StorageView) => Erasure<Fields>,
): Promise<Result<void>> {
  return writeInOneStep(device, "all", (kept) => {
    const { gone, stays } = choose({
      list: (kind) => {
        assertFitsSteps(kind, steps);
        const keyPrefix = keyPrefixOf(kind.name);
        const ofKind = [...kept].filter(([key]) => key.startsWith(keyPrefix));
        return openAll(kind, new Map(ofKind), steps);
      },
    });
    const writes = new Map<string, StoredRecord | undefined>();
    for (const { kind, ids } of gone) {
      assertFitsSteps(kind, steps);
      for (const id of ids) writes.set(keyOf(kind.name, id), undefined);
    }
    if (stays === undefined) return { ok: true, value: writes };

    const { kind, id, fields } = stays;
    assertKeeps(kind, "latest");
    assertFitsSteps(kind, steps);
    const key = keyOf(kind.name, id);
    const opened = openIfKept({ kind, id, stored: kept.get(key), steps });
    if (!opened.ok && opened.error.code === "RECORD_NEWER") return opened;
    const before = opened.ok ? opened.value : undefined;
    writes.set(key, makeRecord({ kind, id, fields, before }));
    return { ok: true, value: writes };
  });
}
