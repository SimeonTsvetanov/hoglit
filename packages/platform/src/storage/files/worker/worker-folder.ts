// The private folder of the browser, as the worker writes into it.
import { INTERNAL_ID } from "@app/core/contracts";
import { openFolder, orNothing } from "../browser-folders.ts";
import type { FileFolder, UnfinishedFile } from "../keep-file.ts";

/**
 * A file that can take another place and name in one step. All browsers we support have the method, but no standard and so
 * no type of the compiler; both arguments are given, because Safari wants them (MDN's compatibility data 8.1.14 and the
 * sources of the three browsers, read on 2026-12-23).
 */
interface MovableFile extends FileSystemFileHandle {
  readonly move: (folder: FileSystemDirectoryHandle, name: string) => Promise<void>;
}

/** Opens the folders for one copy, and makes them when they are not there. */
export async function openWorkerFolder(): Promise<FileFolder> {
  const files = await openFolder("files", { create: true });
  const unfinished = await openFolder("unfinished", { create: true });
  return { begin: () => beginFile(unfinished, files) };
}

async function beginFile(
  unfinished: FileSystemDirectoryHandle,
  files: FileSystemDirectoryHandle,
): Promise<UnfinishedFile> {
  const name = crypto.randomUUID();
  // because the method is there and only its type is missing
  const handle = (await unfinished.getFileHandle(name, { create: true })) as MovableFile;
  const access = await handle.createSyncAccessHandle();
  let length = 0;
  return {
    append: (piece) => {
      const taken = access.write(piece, { at: length });
      length += taken;
      return taken;
    },
    moveUnlessThere: (fingerprint) =>
      // The lock holds for all windows. Without it Chromium refuses the second of two moves to one name.
      navigator.locks.request(`${INTERNAL_ID}:placing:${fingerprint}`, async () => {
        if ((await orNothing(files.getFileHandle(fingerprint))) !== undefined) return false;
        access.flush(); // or a device that loses its power has the name of the file and not yet its bytes
        access.close(); // because an open file does not move
        await handle.move(files, fingerprint);
        return true;
      }),
    remove: async () => {
      access.close();
      await unfinished.removeEntry(name);
    },
  };
}
