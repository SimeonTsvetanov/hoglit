// The body of the storage in a browser: everything is still there after the page has closed.
import { INTERNAL_ID } from "@app/core/contracts";
import { createStorage } from "./create-storage.ts";
import type { StorageBody } from "./eraser-port.ts";
import { createIndexedDbDevice } from "./indexed-db-device.ts";
import type { StorageStep } from "./step.ts";
import { STORAGE_STEPS } from "./steps/list.ts";

/** What a storage in the browser starts with. */
interface IndexedDbStorageOptions {
  /** The storage steps to read with; the app's own by default. */
  readonly steps?: readonly StorageStep[];
}

/**
 * Creates the storage of the web app, in the browser's database with the internal id as its name.
 *
 * It returns at once and opens the database at the first call. When the browser refuses, as some do in a private window,
 * every call answers `STORAGE_BLOCKED` and the next call tries again.
 *
 * @example
 * startApp({ storage: createIndexedDbStorage() });
 */
export function createIndexedDbStorage({
  steps = STORAGE_STEPS,
}: IndexedDbStorageOptions = {}): StorageBody {
  return createStorage(createIndexedDbDevice(INTERNAL_ID), steps);
}
