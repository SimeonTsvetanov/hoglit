// Makes the port for files from a device. What all bodies have in common is behind this one function.
import { attempt } from "../device.ts";
import { fileOfBlob } from "./file-of-blob.ts";
import type { StoredFile, StoredFilesPort } from "./port.ts";

/**
 * The part of a body that touches the device. Every call but `keep` rejects with the device's own error when the device
 * refuses. A file that is not there is no refusal. Its `keep` is `keepFile`, wherever that runs.
 */
export interface FilesDevice extends Pick<
  StoredFilesPort,
  "keep" | "isPersistent" | "askToPersist"
> {
  /** Finds a whole file; `undefined` when there is none. */
  readonly find: (fingerprint: string) => Promise<Blob | undefined>;
  readonly remove: (fingerprint: string) => Promise<void>;
  readonly list: () => Promise<readonly StoredFile[]>;
  readonly removeUnfinished: () => Promise<void>;
  /** Counts the bytes of unfinished files alone. */
  readonly countUnfinished: () => Promise<number>;
}

/** Makes a body for files from the part that touches the device. */
export function createStoredFiles(device: FilesDevice): StoredFilesPort {
  const { keep, list, removeUnfinished, isPersistent, askToPersist } = device;
  return {
    keep,
    isPersistent,
    askToPersist,
    open: async (fingerprint) => {
      assertFingerprint(fingerprint);
      return attempt(async () => {
        const blob = await device.find(fingerprint);
        return blob && fileOfBlob(blob);
      });
    },
    remove: async (fingerprint) => {
      assertFingerprint(fingerprint);
      return attempt(() => device.remove(fingerprint));
    },
    list: () => attempt(list),
    removeUnfinished: () => attempt(removeUnfinished),
    countBytes: () =>
      attempt(async () => {
        const [files, unfinished] = await Promise.all([list(), device.countUnfinished()]);
        return files.reduce((sum, { bytes }) => sum + bytes, unfinished);
      }),
  };
}

/** Any other text would be the name of a file that nobody can have kept, so the caller has mixed something up. */
function assertFingerprint(text: string): void {
  if (/^[0-9a-f]{64}$/.test(text)) return;
  throw new Error(
    `"${text}" is no fingerprint, which has 64 characters from 0-9 and a-f. Hand over the one that "keep" answered.`,
  );
}
