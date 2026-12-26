// Makes the three ports of the storage from a device. All that bodies have in common is behind this one function.
import type * as carry from "./carry.ts";
import { attempt, type StorageDevice } from "./device.ts";
import { erase } from "./erase.ts";
import type { StorageBody } from "./eraser-port.ts";
import { keyOf, keyPrefixOf } from "./keys.ts";
import { assertFitsSteps, assertKeeps } from "./kind-rules.ts";
import type { StorageStep } from "./step.ts";
import { makeRecord, openAll, openIfKept } from "./stored-record.ts";
import { turnInto } from "./turn-into.ts";
import { writeInOneStep } from "./write-in-one-step.ts";

/** Comes when it is asked for: a backup is made seldom, and every other call belongs to the first screen. */
const loadCarry = (): Promise<typeof carry> => import("./carry.ts");

/**
 * Makes a storage body from the part that touches the device.
 *
 * @param device - Keeps plain records by key.
 * @param steps - The storage steps to read with, in the order of their numbers.
 *
 * @example
 * export function createAndroidStorage(): StorageBody {
 *   return createStorage(openAndroidDevice(INTERNAL_ID), STORAGE_STEPS);
 * }
 */
export function createStorage(device: StorageDevice, steps: readonly StorageStep[]): StorageBody {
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
    erase: async (choose) => erase({ device, steps }, choose),
    copyOut: async (kinds) => (await loadCarry()).copyOut({ device, steps }, kinds),
    bringIn: async (incoming) => (await loadCarry()).bringIn({ device, steps }, incoming),
  };
}
