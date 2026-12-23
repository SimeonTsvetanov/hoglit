// How a record becomes something else in one step: `turnInto` of the port.
import type { RecordKind, Result, StoredRecord } from "@app/core/contracts";
import type { StorageDevice } from "./device.ts";
import { keyOf } from "./keys.ts";
import { assertFitsSteps, assertKeeps } from "./kind-rules.ts";
import type { Successors } from "./port.ts";
import type { StorageStep } from "./step.ts";
import { makeRecord, openIfKept, unknownFieldsOf } from "./stored-record.ts";
import { writeInOneStep } from "./write-in-one-step.ts";

/** What every storage is made of. */
interface StorageParts {
  readonly device: StorageDevice;
  readonly steps: readonly StorageStep[];
}

/** Which record turns, and into what. */
interface Turn<Fields, FactFields> extends Successors<Fields, FactFields> {
  readonly kind: RecordKind<Fields>;
  readonly id: string;
}

/** Does what {@link StoragePort.turnInto} promises. */
export async function turnInto<Fields, FactFields>(
  { device, steps }: StorageParts,
  { kind, id, record, factKind, facts }: Turn<Fields, FactFields>,
): Promise<Result<"done" | "gone">> {
  assertKeeps(kind, "latest");
  assertFitsSteps(kind, steps);
  assertKeeps(factKind, "all");
  assertFitsSteps(factKind, steps);
  const key = keyOf(kind.name, id);
  const keyOfFact = (fact: { readonly id: string }): string => keyOf(factKind.name, fact.id);
  let outcome: "done" | "gone" = "gone";
  const written = await writeInOneStep(device, [key, ...facts.map(keyOfFact)], (kept) => {
    const opened = openIfKept({ kind, id, stored: kept.get(key), steps });
    if (!opened.ok) return opened;
    const writes = new Map<string, StoredRecord | undefined>();
    if (opened.value === undefined) return { ok: true, value: writes };
    const unknownFields = unknownFieldsOf(kind, opened.value);
    // They say something about this one thing, so they go on with its id and not with what comes after it.
    const beforeOf = (next: { readonly id: string }) =>
      next.id === id ? unknownFields : undefined;
    for (const fact of facts) {
      const made = makeRecord({ kind: factKind, ...fact, before: beforeOf(fact) });
      const factKey = keyOfFact(fact);
      const isFirst = kept.get(factKey) === undefined && !writes.has(factKey);
      if (isFirst) writes.set(factKey, made);
    }
    writes.set(key, undefined);
    if (record !== undefined) {
      const next = makeRecord({ kind, ...record, before: beforeOf(record) });
      writes.set(keyOf(kind.name, record.id), next);
    }
    outcome = "done";
    return { ok: true, value: writes };
  });
  return written.ok ? { ok: true, value: outcome } : written;
}
