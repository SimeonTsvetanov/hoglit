// The body for files that keeps everything in memory, for tests. In a browser private-folder.ts takes its place.
import { type Bytes, INTERNAL_ID } from "@app/core/contracts";
import { soon } from "../memory-device.ts";
import { createStoredFiles } from "./create-stored-files.ts";
import { type FileFolder, keepFile } from "./keep-file.ts";
import type { StoredFilesPort } from "./port.ts";

/** What the paths of whole and of unfinished files begin with, as in the private folder of a browser. */
const WHOLE = `${INTERNAL_ID}/files/`;
const UNFINISHED = `${INTERNAL_ID}/unfinished/`;

/** What survives closing the app. A test opens a second body over the same disk. */
export interface MemoryDisk {
  /** Every file, by its full path. */
  readonly files: Map<string, Blob>;
  /** Takes a piece for the end of a file and says how many bytes it took. A test puts one here that refuses. */
  append: (path: string, piece: Bytes) => number;
  /** How many files are being copied right now. */
  copies: number;
  /** Whether the browser has promised to keep everything. */
  isPersistent: boolean;
  /** What it answers when it is asked for that. */
  grantsPersistence: boolean;
}

/** Creates an empty disk that takes everything and promises nothing. */
export function createMemoryDisk(): MemoryDisk {
  const files = new Map<string, Blob>();
  return {
    files,
    append: (path, piece) => {
      files.set(path, new Blob([files.get(path) ?? "", piece]));
      return piece.length;
    },
    copies: 0,
    isPersistent: false,
    grantsPersistence: false,
  };
}

/**
 * Creates a place for files that is gone when the page closes.
 *
 * @example
 * const disk = createMemoryDisk();
 * await createMemoryFiles({ disk }).keep(fileOfBlob(new Blob(["Chapter 1"])));
 * const afterRestart = createMemoryFiles({ disk });
 */
export function createMemoryFiles({
  disk = createMemoryDisk(),
}: { readonly disk?: MemoryDisk } = {}): StoredFilesPort {
  const { files } = disk;
  const folder = folderOn(disk);
  const pathsBelow = (start: string) => [...files.keys()].filter((path) => path.startsWith(start));
  const sizeOf = (path: string) => files.get(path)?.size ?? 0;
  return createStoredFiles({
    keep: async (source) => {
      disk.copies += 1;
      try {
        return await keepFile(folder, source);
      } finally {
        disk.copies -= 1;
      }
    },
    find: (fingerprint) => soon(() => files.get(WHOLE + fingerprint)),
    remove: (fingerprint) =>
      soon(() => {
        files.delete(WHOLE + fingerprint);
      }),
    list: () =>
      soon(() =>
        pathsBelow(WHOLE).map((path) => ({
          fingerprint: path.slice(WHOLE.length),
          bytes: sizeOf(path),
        })),
      ),
    removeUnfinished: () =>
      soon(() => {
        if (disk.copies > 0) return;
        for (const path of pathsBelow(UNFINISHED)) files.delete(path);
      }),
    countUnfinished: () =>
      soon(() => pathsBelow(UNFINISHED).reduce((sum, path) => sum + sizeOf(path), 0)),
    isPersistent: () => soon(() => disk.isPersistent),
    askToPersist: () => soon(() => (disk.isPersistent ||= disk.grantsPersistence)),
  });
}

/** The smallest example of what `keepFile` asks of a device. */
function folderOn(disk: MemoryDisk): FileFolder {
  const { files } = disk;
  return {
    begin: () =>
      soon(() => {
        const path = UNFINISHED + crypto.randomUUID();
        files.set(path, new Blob());
        return {
          append: (piece) => disk.append(path, piece),
          moveUnlessThere: (fingerprint) =>
            soon(() => {
              if (files.has(WHOLE + fingerprint)) return false;
              files.set(WHOLE + fingerprint, files.get(path) ?? new Blob());
              files.delete(path);
              return true;
            }),
          remove: () =>
            soon(() => {
              files.delete(path);
            }),
        };
      }),
  };
}
