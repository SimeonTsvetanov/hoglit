// The second copy of the records in the Android app. Its other half is
// android/app/src/main/java/com/hoglit/app/copy/CopyPlugin.kt.
import type { CopiedCell, SecondCopy } from "./second-copy.ts";

/** How a page asks Kotlin for the copy: what Capacitor puts into it, as far as it is used here. */
export interface CopyBridge {
  /** One call, one answer. It rejects when Kotlin refuses. */
  readonly nativePromise: (
    plugin: "Copy",
    method: "readAll" | "write" | "replaceAll",
    options: object,
  ) => Promise<unknown>;
}

/** Asks Kotlin for everything that the second place does. */
export function createPhoneCopy(bridge: CopyBridge): SecondCopy {
  return {
    readAll: async () => {
      // because both halves are ours and are released together
      const answer = (await bridge.nativePromise("Copy", "readAll", {})) as {
        readonly cells: readonly CopiedCell[];
      };
      return answer.cells;
    },
    write: async (cells) => {
      await bridge.nativePromise("Copy", "write", { cells });
    },
    replaceAll: async (cells) => {
      await bridge.nativePromise("Copy", "replaceAll", { cells });
    },
  };
}
