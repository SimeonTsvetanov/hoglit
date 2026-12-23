// The classic mistake of a new storage device, for the test of the kit in memory and in a real browser.
import type { StorageDevice } from "../../device.ts";

/** Makes a `replace` that waits between reading and writing, so that a write in between is lost. */
export function waitingReplace(device: StorageDevice): StorageDevice["replace"] {
  return async (key, next) => {
    const record = next(await device.get(key));
    await device.replace(key, () => record);
  };
}
