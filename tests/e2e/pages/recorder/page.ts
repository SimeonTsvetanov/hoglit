// The page of the recorder tests: an app that is nothing but the recorder over the real storage, with the clock of the
// browser. It draws nothing; the spec beside it calls the functions below, through `window.recorderPage`.
import { defineModule, type EventPayload, type Locator } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { OPEN_SESSION, SESSION } from "@app/core/sessions";
import { platformStorage, storagePort } from "@app/platform/storage";
import { createIndexedDbStorage } from "@app/platform/storage/indexed-db";
import { shellEvents } from "../../../../app/src/shell/events/index.ts";
import {
  type OpenBook,
  openBook,
  shellRecorder,
  startRecorder,
} from "../../../../app/src/shell/recorder/index.ts";
import { startRegistry } from "../../../../app/src/shell/registry/index.ts";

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
  modules: [platformStorage, shellEvents, shellRecorder, listener],
  bodies: [storagePort.bind(storage)],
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
  /** What lies in the storage and what was heard, once the sessions of the last start are closed. */
  look: async () => {
    await started;
    return {
      open: valueOf(await storage.list(OPEN_SESSION)).records,
      closed: valueOf(await storage.list(SESSION)).records,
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
