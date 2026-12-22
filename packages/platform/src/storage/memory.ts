// The body of the storage port that keeps everything in memory: for tests, and until a device body exists.
import type { StoragePort } from "./port.ts";
import type { StorageStep } from "./step.ts";

/** What a memory storage starts with. */
interface MemoryStorageOptions {
  /** What survives closing the app: full key → JSON text. A test opens a second storage over the same cells. */
  readonly cells?: Map<string, string>;
  /** The storage steps to read with; the app's own by default. */
  readonly steps?: readonly StorageStep[];
}

/** Creates a storage that is gone when the page closes. */
export const createMemoryStorage: (options?: MemoryStorageOptions) => StoragePort = () => {
  throw new Error("T-10 builds this");
};
