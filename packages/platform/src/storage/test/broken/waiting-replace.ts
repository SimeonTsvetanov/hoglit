// The classic mistake of a new storage device, for the test of the kit in memory and in a real browser.
import type { StorageDevice } from "../../device.ts";

/** Makes a `replace` that waits between reading and writing, so that a write in between is lost. */
export function waitingReplace(device: StorageDevice): StorageDevice["replace"] {
  return async (keys, next) => {
    const kept = await Promise.all(keys.map(async (key) => [key, await device.get(key)] as const));
    const writes = next(new Map(kept));
    await device.replace(keys, () => writes);
  };
}
