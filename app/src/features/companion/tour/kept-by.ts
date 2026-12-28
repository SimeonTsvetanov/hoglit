// Where the hedgehog keeps what it has: in the storage of the reader, or, while somebody looks at the finished ship, in one that forgets.
import type { ModuleContext } from "@app/core/contracts";
import { type StoragePort, storagePort } from "@app/platform/storage";

let onTour: StoragePort | undefined;
const whoAsks = new Set<() => void>();

/** Lets everything of the hedgehog read and write there from now on. `undefined` gives it back the storage of the reader. */
export function keepIn(storage: StoragePort | undefined): void {
  onTour = storage;
  for (const tell of whoAsks) tell();
}

/** Whether a tour has begun. */
export const isOnTour = (): boolean => onTour !== undefined;

/** Tells when one begins or ends. Returns what stops it, as `useSyncExternalStore` wants it. */
export function onTourChange(tell: () => void): () => void {
  whoAsks.add(tell);
  return () => {
    whoAsks.delete(tell);
  };
}

/**
 * Returns the storage for what the hedgehog shows and for what the reader changes on the ship. What reading has earned is not kept
 * with it but with the storage itself: it is real also during a tour.
 */
export const storageOf = (context: ModuleContext): StoragePort =>
  onTour ?? context.bodyOf(storagePort);
