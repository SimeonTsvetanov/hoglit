// Makes the storage port from a device. All that bodies have in common is behind this one function.
import type { Result, Stored, StoredRecord } from "@app/core/contracts";
import { attempt, type StorageDevice } from "./device.ts";
import { keyOf, keyPrefixOf } from "./keys.ts";
import { type AnyKind, assertFitsSteps, assertKeeps } from "./kind-rules.ts";
import type { RecordList, StoragePort, UnreadRecord } from "./port.ts";
import type { StorageStep } from "./step.ts";
import { makeRecord, type OpenOptions, openRecord } from "./stored-record.ts";

/** Opens what a key holds; `undefined` stays `undefined`, because a record that is not there is no failure. */
function openIfKept<Fields>(options: OpenOptions<Fields>): Result<Stored<Fields> | undefined> {
  return options.stored === undefined ? { ok: true, value: undefined } : openRecord(options);
}

/**
 * Lets `decide` choose, inside the uninterrupted step of the device, what to store.
 *
 * What `decide` refuses or throws is carried around the device and not through it: a database would report a bug of the
 * caller as an error of its own, and the reader would hear of a full or blocked storage.
 */
async function replaceWith(
  device: StorageDevice,
  key: string,
  decide: (stored: unknown) => Result<StoredRecord>,
): Promise<Result<void>> {
  // Two lists of at most one, because the compiler does not see that a callback gives a variable its value.
  const refusals: Result<void>[] = [];
  const bugs: unknown[] = [];
  const written = await attempt(() =>
    device.replace(key, (stored) => {
      try {
        const decided = decide(stored);
        if (decided.ok) return decided.value;
        refusals.push(decided);
      } catch (bug: unknown) {
        bugs.push(bug);
      }
      return undefined;
    }),
  );
  if (bugs.length > 0) throw bugs[0];
  return refusals[0] ?? written;
}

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
      return replaceWith(device, keyOf(kind.name, id), (stored) => {
        const opened = openIfKept({ kind, id, stored, steps });
        if (!opened.ok) return opened;
        const before = opened.value;
        // `next` gets a copy, because it may edit what it gets, and the unknown fields are put back from `before`.
        const fields = next(structuredClone(before));
        return { ok: true, value: makeRecord({ kind, id, fields, before }) };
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
        device.replace(key, (stored) => (stored === undefined ? record : undefined)),
      );
    },
  };
}
