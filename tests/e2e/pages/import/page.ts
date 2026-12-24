// The import with everything a browser brings to it: its file window, its database and its private folder. Only the engine
// is made up, because the app has none yet. The button picks files and brings them to the shelf.
import { BOOK, EDITION } from "@app/core/library";
import { valueOf } from "@app/core/contracts/kit";
import { filesPort, platformFiles } from "@app/platform/files";
import { createWebFiles } from "@app/platform/files/web";
import { platformStorage, storagePort, storedFilesPort } from "@app/platform/storage";
import { createIndexedDbStorage } from "@app/platform/storage/indexed-db";
import { createPrivateFolder } from "@app/platform/storage/private-folder";
import { shellEvents } from "../../../../app/src/shell/events/index.ts";
import {
  type ImportAnswer,
  importBooks,
  shellImport,
} from "../../../../app/src/shell/import/index.ts";
import { createTaleEngine } from "../../../../app/src/shell/import/test/made-up-tales.ts";
import { shellRegistry, startRegistry } from "../../../../app/src/shell/registry/index.ts";

const files = createWebFiles();
const storage = createIndexedDbStorage();
const storedFiles = createPrivateFolder();

const registry = startRegistry({
  modules: [
    platformFiles,
    platformStorage,
    shellEvents,
    shellRegistry,
    shellImport,
    createTaleEngine(() => undefined),
  ],
  bodies: [filesPort.bind(files), storagePort.bind(storage), storedFilesPort.bind(storedFiles)],
  dormant: new Set(),
  hasPro: false,
  personalOff: new Set(),
  savePersonal: () => Promise.resolve({ ok: true, value: undefined }),
});

const answers: ImportAnswer[] = [];

async function add(): Promise<void> {
  const picked = await files.pick({ several: true });
  answers.push(...(await importBooks(registry.contextOf("shell.import"), picked)));
}

/** Reads the text of a stored file. */
async function readText(fingerprint: string | undefined): Promise<string | undefined> {
  if (fingerprint === undefined) return undefined;
  const file = valueOf(await storedFiles.open(fingerprint));
  return file?.blob.text();
}

/** Returns every book with the bytes of its file and of its cover, as they lie on the device. */
async function listShelf() {
  const books = valueOf(await storage.list(BOOK)).records;
  return Promise.all(
    books.map(async ({ id, title }) => {
      const edition = valueOf(await storage.read(EDITION, id));
      return {
        id,
        title,
        original: await readText(id),
        cover: await readText(edition?.cover?.fingerprint),
      };
    }),
  );
}

document.querySelector("button")?.addEventListener("click", () => void add());

const importPage = { listAnswers: () => answers, listShelf };

declare global {
  interface Window {
    /** What a spec may call inside the browser. */
    importPage: typeof importPage;
  }
}

window.importPage = importPage;
