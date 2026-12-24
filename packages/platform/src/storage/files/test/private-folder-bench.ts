// The bench of the private folder. It works only inside a page of a real browser: tests/e2e/pages/storage opens one.
import { valueOf } from "@app/core/contracts/kit";
import { COPYING_LOCK } from "../browser-folders.ts";
import { createPrivateFolder } from "../private-folder.ts";
import type { StoredFilesBench, Refusal } from "./bench.ts";
import { sourceOf } from "./made-up-files.ts";

/** What goes wrong in the worker: a refusal, or the app is closed after the last byte and before the file has its name. */
export type Fault = Refusal | "cutOff";

const startRefusingWorker = (fault: Fault): Worker =>
  new Worker(new URL("../worker/test/refusing-worker.ts", import.meta.url), {
    name: fault,
    type: "module",
  });

/**
 * Creates the bench over the browser's own private folder, which has to be empty: every promise needs a new browser context.
 *
 * @param open - The body on the bench: the private folder, or a deliberately broken one that shows what the kit finds.
 */
export function createPrivateFolderBench(open = createPrivateFolder): StoredFilesBench {
  let startWorker: (() => Worker) | undefined;
  return {
    open: () => open(startWorker && { startWorker }),
    refuseSecondPieces: (how) => {
      startWorker = () => startRefusingWorker(how);
    },
    leaveUnfinished: async (beginning) => {
      const worker = startRefusingWorker("cutOff");
      void createPrivateFolder({ startWorker: () => worker }).keep(sourceOf(beginning));
      await new Promise((resolve) => {
        worker.onmessage = resolve;
      });
      worker.terminate();
      // The browser takes the lock from a worker that has ended, but not at once.
      await navigator.locks.request(COPYING_LOCK, () => undefined);
    },
    // Played, because the browsers decide by rules of their own, and Firefox asks the reader.
    answerPersistence: (answer) => {
      let isPersistent = false;
      navigator.storage.persisted = () => Promise.resolve(isPersistent);
      navigator.storage.persist = () => {
        isPersistent ||= answer;
        return Promise.resolve(isPersistent);
      };
    },
    names: async () => {
      valueOf(await createPrivateFolder().list()); // or an empty list would mean that nobody could look
      return namesIn(await navigator.storage.getDirectory());
    },
  };
}

/** Lists the paths of all files below a folder. */
async function namesIn(folder: FileSystemDirectoryHandle): Promise<readonly string[]> {
  const names: string[] = [];
  for await (const handle of folder.values()) {
    const below = handle.kind === "directory" ? await namesIn(handle) : undefined;
    names.push(...(below?.map((name) => `${handle.name}/${name}`) ?? [handle.name]));
  }
  return names;
}
