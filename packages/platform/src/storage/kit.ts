// The kit of the storage port: what every body promises, whatever keeps its records. For tests only.
import type { KitCheck } from "@app/core/contracts";
import type { StoragePort } from "./port.ts";
import type { SavedCopy, StorageStep } from "./step.ts";

/** What the test of a body offers the kit: one device, empty at first. */
export interface StorageBench {
  /** Opens the storage. Opened again, it is the app after a restart or in a second tab. */
  readonly open: (steps: readonly StorageStep[]) => StoragePort;
  /** Puts records in place as they are, as if another version of the app had left them. */
  readonly restore: (copy: SavedCopy) => Promise<void>;
  /** From now on every `change` and `add` fails for this reason. Reading works. */
  readonly refuseWrites: (reason: "STORAGE_FULL" | "STORAGE_BLOCKED") => void;
  /** Lists every name used outside the body: full keys, databases, folders. */
  readonly names: () => Promise<readonly string[]>;
}

/** Everything a storage body promises. TODO(T-10): the promises; until then an empty kit proves nothing. */
export const STORAGE_KIT: readonly KitCheck<StorageBench>[] = [];
