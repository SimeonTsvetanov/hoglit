// Where the files lie in a browser: in its private folder for our address (OPFS), which no other address and no file window
// shows. The page and the worker both come through here, so that they mean the same place.
import { INTERNAL_ID } from "@app/core/contracts";

/**
 * Our two folders, both in one with the internal id as its name. `files` holds whole files, each under its fingerprint.
 * `unfinished` holds what is being written, or was when the app ended.
 */
export type FolderName = "files" | "unfinished";

/** The lock of the browser that says whether any window is copying a file: shared by all who do. */
export const COPYING_LOCK = `${INTERNAL_ID}:copying-files`;

/**
 * Opens one of our folders.
 *
 * @param options - `create`: makes the folder when it is not there. Only who writes may ask for it: on a full disk it
 * fails, and then nobody could read either. Without it a missing folder rejects with `NotFoundError`.
 */
export async function openFolder(
  name: FolderName,
  options?: { readonly create: true },
): Promise<FileSystemDirectoryHandle> {
  return (await openOwnFolder(options)).getDirectoryHandle(name, options);
}

/** Removes one of our folders with everything in it. Without the folder it rejects with `NotFoundError`. */
export async function removeFolder(name: FolderName): Promise<void> {
  await (await openOwnFolder()).removeEntry(name, { recursive: true });
}

/** Rejects where a browser has no private folder, as in some private windows; the reader then hears `STORAGE_BLOCKED`. */
async function openOwnFolder(
  options?: FileSystemGetDirectoryOptions,
): Promise<FileSystemDirectoryHandle> {
  const root = await navigator.storage.getDirectory();
  return root.getDirectoryHandle(INTERNAL_ID, options);
}

/** Waits for a call about one file or folder. The value is `undefined` when the browser says that it is not there. */
export async function orNothing<Value>(call: Promise<Value>): Promise<Value | undefined> {
  try {
    return await call;
  } catch (cause: unknown) {
    if (cause instanceof DOMException && cause.name === "NotFoundError") return undefined;
    throw cause;
  }
}
