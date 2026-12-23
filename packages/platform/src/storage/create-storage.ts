// Makes the storage port from a device. All that bodies have in common is behind this one function.
import type { Stored } from "@app/core/contracts";
import { attempt, type StorageDevice } from "./device.ts";
import { keyOf, keyPrefixOf } from "./keys.ts";
import { type AnyKind, assertFitsSteps, assertKeeps } from "./kind-rules.ts";
import type { RecordList, StoragePort, UnreadRecord } from "./port.ts";
import type { StorageStep } from "./step.ts";
import { makeRecord, openIfKept, openRecord } from "./stored-record.ts";
import { turnInto } from "./turn-into.ts";
import { writeInOneStep } from "./write-in-one-step.ts";

/** Opens every record of a list. One that cannot be opened goes to `unread` and stops no other. */
function openAll<Fields>(
  kind: AnyKind<Fields>,
  storedByKey: ReadonlyMap<string, unknown>,
  steps: readonly StorageStep[],
): RecordList<Fields> {
  const records: Stored<Fields>[] = [];
  const unread: UnreadRecord[] = [];
  for (const [key, stored] of storedByKey) {
    const id = key.slice(keyPrefixOf(kind.name).length);
    const opened = openRecord({ kind, id, stored, steps });
    if (opened.ok) records.push(opened.value);
    else unread.push({ id, error: opened.error });
  }
  return { records, unread };
}

/**
 * Makes a storage body from the part that touches the device.
 *
 * @param device - Keeps plain records by key.
 * @param steps - The storage steps to read with, in the order of their numbers.
 *
 * @example
 * export function createAndroidStorage(): StoragePort {
 *   return createStorage(openAndroidDevice(INTERNAL_ID), STORAGE_STEPS);
 * }
 */
export function createStorage(device: StorageDevice, steps: readonly StorageStep[]): StoragePort {
  return {
    read: async (kind, id) => {
      assertFitsSteps(kind, steps);
      const key = keyOf(kind.name, id);
      const answer = await attempt(() => device.get(key));
      return answer.ok ? openIfKept({ kind, id, stored: answer.value, steps }) : answer;
    },
    list: async (kind) => {
      assertFitsSteps(kind, steps);
      const keyPrefix = keyPrefixOf(kind.name);
      const answer = await attempt(() => device.getAll(keyPrefix));
      return answer.ok ? { ok: true, value: openAll(kind, answer.value, steps) } : answer;
    },
    change: async (kind, id, next) => {
      assertKeeps(kind, "latest");
      assertFitsSteps(kind, steps);
      const key = keyOf(kind.name, id);
      return writeInOneStep(device, [key], (kept) => {
        const opened = openIfKept({ kind, id, stored: kept.get(key), steps });
        if (!opened.ok) return opened;
        const before = opened.value;
        // `next` gets a copy, because it may edit what it gets, and the unknown fields are put back from `before`.
        const fields = next(structuredClone(before));
        return { ok: true, value: new Map([[key, makeRecord({ kind, id, fields, before })]]) };
      });
    },
    remove: async (kind, id) => {
      assertKeeps(kind, "latest");
      assertFitsSteps(kind, steps);
      const key = keyOf(kind.name, id);
      return attempt(() => device.remove(key));
    },
    add: async (kind, id, fact) => {
      assertKeeps(kind, "all");
      assertFitsSteps(kind, steps);
      const key = keyOf(kind.name, id);
      // Made before the device is asked, so that a wrong fact is found also when its id is already used.
      const record = makeRecord({ kind, id, fields: fact });
      return attempt(() =>
        device.replace(
          [key],
          (kept) => new Map(kept.get(key) === undefined ? [[key, record]] : []),
        ),
      );
    },
    turnInto: async (kind, id, into) => turnInto({ device, steps }, { kind, id, ...into }),
    claim: async (kind, id) => {
      assertKeeps(kind, "latest");
      assertFitsSteps(kind, steps);
      const name = keyOf(kind.name, id);
      return attempt(() => device.claim(name));
    },
  };
}
