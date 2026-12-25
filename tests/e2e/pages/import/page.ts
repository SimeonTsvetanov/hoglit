// The import with everything a browser brings to it: its file window, its database and its private folder. Only the engine
// is made up, because the app has none yet. The button picks files and brings them to the shelf. At the start the page clears
// up what the last one has left, as the app does.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { BOOK, EDITION } from "@app/core/library";
import { valueOf } from "@app/core/contracts/kit";
import { filesPort, platformFiles } from "@app/platform/files";
import { createWebFiles } from "@app/platform/files/web";
import { platformStorage, storagePort, storedFilesPort } from "@app/platform/storage";
import { createIndexedDbStorage } from "@app/platform/storage/indexed-db";
import { createPrivateFolder } from "@app/platform/storage/private-folder";
import { shellEvents } from "../../../../app/src/shell/events/index.ts";
import {
  ARRIVAL,
  finishLeftImports,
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
const registryContext = registry.contextOf("shell.import");
/** The context of the app, and a spec that wants to can hear at once what was added: it may not live to see an answer. */
const context: ModuleContext = {
  ...registryContext,
  send: (name, payload) => {
    registryContext.send(name, payload);
    // because the compiler does not follow the name of an event to its payload, and an import sends only `book.added`
    window.tellAdded?.((payload as { readonly bookId: string }).bookId);
  },
};

const told: Failure[] = [];
const cleared = finishLeftImports(context, (failure) => told.push(failure));

async function add(): Promise<void> {
  const picked = await files.pick({ several: true });
  answers.push(...(await importBooks(context, picked)));
}

/** Reads the text of a stored file. */
async function readText(fingerprint: string | undefined): Promise<string | undefined> {
  if (fingerprint === undefined) return undefined;
  const file = valueOf(await storedFiles.open(fingerprint));
  return file?.blob?.text();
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

/** Waits until the start has cleared up, and returns what the reader was told and what is still on its way. */
async function lookAfterStart() {
  await cleared;
  const files = valueOf(await storedFiles.list());
  return {
    told,
    arrivals: valueOf(await storage.list(ARRIVAL)).records.length,
    fingerprints: files.map(({ fingerprint }) => fingerprint),
  };
}

const importPage = { listAnswers: () => answers, listShelf, lookAfterStart };

declare global {
  interface Window {
    /** What a spec may call inside the browser. */
    importPage: typeof importPage;
    /** What a spec may put here before the page loads. It gets the id of each new book when it is added. */
    tellAdded?: (bookId: string) => void;
  }
}

window.importPage = importPage;
