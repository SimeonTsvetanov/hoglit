// A file of the browser in the form that the rest of the app reads.
import type { GivenFile } from "./port.ts";

/**
 * Wraps a `File` without reading it. A `File` only points at the bytes on the disk, so what is in memory is the part that
 * somebody asks for, and only for as long as they hold it.
 */
export function giveFile(file: File): GivenFile {
  return {
    name: file.name,
    size: file.size,
    read: async (from, to) => {
      try {
        return { ok: true, value: new Uint8Array(await file.slice(from, to).arrayBuffer()) };
      } catch (cause: unknown) {
        return { ok: false, error: { code: "FILE_NOT_READ", cause } };
      }
    },
  };
}
