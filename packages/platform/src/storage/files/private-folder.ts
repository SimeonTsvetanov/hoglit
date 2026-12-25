// The body for files in a browser: they lie in its private folder and are still there after the page has closed.
import {
  COPYING_LOCK,
  type FolderName,
  openFolder,
  orNothing,
  removeFolder,
} from "./browser-folders.ts";
import { createWorkerCopy } from "./copy-in-worker.ts";
import { createStoredFiles } from "./create-stored-files.ts";
import type { MeasuringFiles } from "./port.ts";

/** What the private folder starts with. */
interface PrivateFolderOptions {
  /** Starts the worker that writes; the app's own by default. A test starts one whose disk refuses. */
  readonly startWorker?: () => Worker;
}

/** Written out in one piece, because Vite looks for these words to find the worker and build it. */
const startCopyWorker = (): Worker =>
  new Worker(new URL("./worker/copy-worker.ts", import.meta.url), { type: "module" });

/**
 * Creates the place for files of the web app, in the private folder that the browser has for our address.
 *
 * It returns at once and asks the browser for nothing before the first call. When the browser has no such folder, as some
 * in a private window, every call about files answers `STORAGE_BLOCKED`, and the two about the promise answer no.
 *
 * @example
 * startApp({ storage: createIndexedDbStorage(), storedFiles: createPrivateFolder() });
 */
export function createPrivateFolder({
  startWorker = startCopyWorker,
}: PrivateFolderOptions = {}): MeasuringFiles {
  const copy = createWorkerCopy(startWorker);
  const files = createStoredFiles({
    keep: (source) => copy(source),
    find: async (fingerprint) => {
      const files = await orNothing(openFolder("files"));
      const handle = files && (await orNothing(files.getFileHandle(fingerprint)));
      return handle && orNothing(handle.getFile());
    },
    remove: async (fingerprint) => {
      const files = await orNothing(openFolder("files"));
      await (files && orNothing(files.removeEntry(fingerprint)));
    },
    list: async () => {
      const files = await listFolder("files");
      return files.map(({ name, size }) => ({ fingerprint: name, bytes: size }));
    },
    removeUnfinished: () =>
      // Who copies holds the lock too. Without it at once, somebody is copying.
      navigator.locks.request(COPYING_LOCK, { ifAvailable: true }, async (lock) => {
        if (lock !== null) await orNothing(removeFolder("unfinished"));
      }),
    countUnfinished: async () => {
      const files = await listFolder("unfinished");
      return files.reduce((sum, { size }) => sum + size, 0);
    },
    isPersistent: () => answerOrNo(() => navigator.storage.persisted()),
    askToPersist: () => answerOrNo(() => navigator.storage.persist()),
  });
  return { ...files, measure: (source) => copy(source, true) };
}

/** Lists the files in a folder, without reading them. One that is removed meanwhile is left out. */
async function listFolder(name: FolderName): Promise<readonly File[]> {
  const folder = await orNothing(openFolder(name));
  if (folder === undefined) return [];
  const listed: File[] = [];
  for await (const handle of folder.values()) {
    if (handle.kind !== "file") continue; // because we make no folders in here, but a later version may
    const file = await orNothing(handle.getFile());
    if (file !== undefined) listed.push(file);
  }
  return listed;
}

/** A browser that cannot be asked has promised nothing. */
async function answerOrNo(ask: () => Promise<boolean>): Promise<boolean> {
  try {
    return await ask();
  } catch {
    return false;
  }
}
