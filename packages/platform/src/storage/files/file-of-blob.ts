// Makes a file that is read a part at a time from what a browser calls a Blob.
import { attempt } from "../device.ts";
import type { BlobFile } from "./port.ts";

/**
 * Lets a `Blob` be read a part at a time: a stored file, or bytes that the app made itself, such as a small cover that was
 * just drawn.
 *
 * When the bytes behind it are gone, `read` answers `STORAGE_BLOCKED`. So a file that the reader picked does not come through
 * here: it was changed or removed outside the app, and the words of that code would blame the storage. `platform.files` hands
 * it out, with failures of its own.
 */
export function fileOfBlob(blob: Blob): BlobFile {
  return {
    blob,
    size: blob.size,
    read: (from, to) =>
      attempt(async () => new Uint8Array(await blob.slice(from, to).arrayBuffer())),
  };
}
