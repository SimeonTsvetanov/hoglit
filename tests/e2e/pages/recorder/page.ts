// The page of the recorder tests: an app that is nothing but the recorder over the real storage, with the clock of the
// browser. It draws nothing; the spec beside it calls the functions below, through `window.recorderPage`.
import { defineModule, type EventPayload, type Locator } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { EARLIER_GROWTH } from "@app/core/companion";
import { OPEN_SESSION, SESSION } from "@app/core/sessions";
import { filesPort, platformFiles } from "@app/platform/files";
import { createWebFiles } from "@app/platform/files/web";
import { eraserPort, platformStorage, storagePort, storedFilesPort } from "@app/platform/storage";
import { createIndexedDbStorage } from "@app/platform/storage/indexed-db";
import { createPrivateFolder } from "@app/platform/storage/private-folder";
import { shellEvents } from "../../../../app/src/shell/events/index.ts";
import { shellImport } from "../../../../app/src/shell/import/index.ts";
import {
  deleteHistory,
  type OpenBook,
  openBook,
  shellRecorder,
  startRecorder,
} from "../../../../app/src/shell/recorder/index.ts";
import { shellRegistry, startRegistry } from "../../../../app/src/shell/registry/index.ts";

const storage = createIndexedDbStorage();
/** Every `session.ended` that was sent in this tab. */
const heard: EventPayload<"session.ended">[] = [];

/** Stands for the hedgehog, which grows with each session. */
const listener = defineModule({
  id: "shell.look",
  wave: 1,
  what: "Made up for a test",
  needs: [],
  switchedOff: "never",
  emits: [],
  hears: { "session.ended": () => Promise.resolve((ended) => void heard.push(ended)) },
});

const registry = startRegistry({
  modules: [
    platformFiles,
    platformStorage,
    shellEvents,
    shellRegistry,
    shellImport, // only for its claim of the shelf
    shellRecorder,
    listener,
  ],
  bodies: [
    filesPort.bind(createWebFiles()),
    storagePort.bind(storage),
    eraserPort.bind(storage),
    storedFilesPort.bind(createPrivateFolder()),
  ],
  dormant: new Set(),
  hasPro: false,
  personalOff: new Set(),
  savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
});
const context = registry.contextOf("shell.recorder");
const started = startRecorder(context, {
  appVersion: "test",
  tellReader: ({ code, cause }) => {
    throw new Error(`The reader was told ${code}, and nothing goes wrong here.`, { cause });
  },
});

const from: Locator = {
  chapter: 0,
  charactersBefore: 0,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: 0,
};
let book: OpenBook | undefined;

const recorderPage = {
  open: (): void => {
    book = openBook(context, { editionId: "e1", from });
  },
  close: async (): Promise<void> => book?.close(),
  /** Adds closed sessions of an hour, each on a day of its own, made after the pattern of the one that is open. */
  addPast: async (count: number): Promise<void> => {
    const [open] = valueOf(await storage.list(OPEN_SESSION)).records;
    if (open === undefined) throw new Error("Open a book first: its session is the pattern.");
    const days = Array.from({ length: count }, (_, index) =>
      new Date(Date.UTC(2000, 0, 1 + index)).toISOString().slice(0, 10),
    );
    const adding = days.map((day) =>
      storage.add(SESSION, `past-${day}`, { ...open, day, activeSeconds: 3_600 }),
    );
    for (const added of await Promise.all(adding)) valueOf(added);
  },
  /** Deletes the history, and returns how many milliseconds that took. */
  deleteHistory: async (): Promise<number> => {
    const start = performance.now();
    valueOf(await deleteHistory(context));
    return performance.now() - start;
  },
  /** What lies in the storage and what was heard, once the sessions of the last start are closed. */
  look: async () => {
    await started;
    return {
      open: valueOf(await storage.list(OPEN_SESSION)).records,
      closed: valueOf(await storage.list(SESSION)).records,
      earlier: valueOf(await storage.read(EARLIER_GROWTH, "app")),
      heard: heard.map(({ sessionId }) => sessionId),
    };
  },
};

declare global {
  interface Window {
    /** What a spec may call inside the browser. */
    recorderPage: typeof recorderPage;
  }
}

window.recorderPage = recorderPage;
