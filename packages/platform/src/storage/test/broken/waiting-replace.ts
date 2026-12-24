// The classic mistake of a new storage device, for the test of the kit in memory and in a real browser.
import { INTERNAL_ID } from "@app/core/contracts";
import type { StorageDevice } from "../../device.ts";

/** Makes a `replace` that waits between reading and writing, so that a write in between is lost. */
export function waitingReplace(device: StorageDevice): StorageDevice["replace"] {
  return async (keys, next) => {
    const readKeys = async (asked: readonly string[]) =>
      new Map(await Promise.all(asked.map(async (key) => [key, await device.get(key)] as const)));
    const writes = next(await (keys === "all" ? device.getAll(INTERNAL_ID) : readKeys(keys)));
    await device.replace(keys, () => writes);
  };
}
