// The body of the storage in the Android app: the database of the page, and a second copy where only the reader deletes it.
import { INTERNAL_ID } from "@app/core/contracts";
import { createStorage } from "./create-storage.ts";
import type { StorageBody } from "./eraser-port.ts";
import { createIndexedDbDevice } from "./indexed-db-device.ts";
import { type CopyBridge, createPhoneCopy } from "./phone-copy.ts";
import { createCopiedDevice } from "./second-copy.ts";
import { STORAGE_STEPS } from "./steps/list.ts";

export type { CopyBridge } from "./phone-copy.ts";

/** The first screen and the hedgehog on it are drawn by then. */
const QUIET_AFTER_MS = 5000;

/**
 * Creates the storage of the Android app. Only the records come back when the web view was emptied: books and covers that lay in the
 * app are gone.
 */
export function createAndroidStorage(bridge: CopyBridge): StorageBody {
  const device = createCopiedDevice({
    device: createIndexedDbDevice(INTERNAL_ID),
    copy: createPhoneCopy(bridge),
    memory: localStorage,
    whenQuiet: (act) => {
      setTimeout(act, QUIET_AFTER_MS);
    },
  });
  return createStorage(device, STORAGE_STEPS);
}
