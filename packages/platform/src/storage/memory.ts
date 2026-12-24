// The body of the storage that keeps everything in memory, for tests. In a browser indexed-db.ts takes its place.
import { createStorage } from "./create-storage.ts";
import type { StorageBody } from "./eraser-port.ts";
import { createMemoryDevice } from "./memory-device.ts";
import type { StorageStep } from "./step.ts";
import { STORAGE_STEPS } from "./steps/list.ts";

/** What a memory storage starts with. */
interface MemoryStorageOptions {
  /** What survives closing the app: full key → JSON text. A test opens a second storage over the same cells. */
  readonly cells?: Map<string, string>;
  /** The storage steps to read with; the app's own by default. */
  readonly steps?: readonly StorageStep[];
}

/**
 * Creates a storage that is gone when the page closes.
 *
 * @example
 * const cells = new Map<string, string>();
 * await createMemoryStorage({ cells }).change(PERSONAL_SWITCH, "feature.stats", () => ({ isOn: false }));
 * const afterRestart = createMemoryStorage({ cells });
 */
export function createMemoryStorage({
  cells = new Map(),
  steps = STORAGE_STEPS,
}: MemoryStorageOptions = {}): StorageBody {
  return createStorage(createMemoryDevice(cells), steps);
}
