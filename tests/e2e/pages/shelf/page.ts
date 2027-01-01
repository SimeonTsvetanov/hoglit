// The app with every module awake, over the real storage of the browser, so that a book outlives a reload. A spec fills the
// shelf through `window.shelfPage`, and tells it what the reading screen tells it when a page is turned.
import "../../../../app/src/app.css";
import { defineModule, type Edition, type Locator } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { type Book, BOOK, EDITION, OWN_SHELF } from "@app/core/library";
import { PLACE } from "@app/core/locator";
import { filesPort } from "@app/platform/files";
import { createWebFiles } from "@app/platform/files/web";
import { mediaPort } from "@app/platform/media";
import { createWebMedia } from "@app/platform/media/web";
import { identityPort } from "@app/platform/identity";
import { createWebIdentity } from "@app/platform/identity/web";
import { netPort } from "@app/platform/net";
import { createWebNet } from "@app/platform/net/web";
import { reminderPort } from "@app/platform/reminder";
import { createNoReminder } from "@app/platform/reminder/web";
import { GOOGLE_APP } from "../../../../app/src/server.ts";
import { voicePort } from "@app/platform/voice";
import { createWebVoice } from "@app/platform/voice/web";
import { fileOfBlob, storagePort, storedFilesPort } from "@app/platform/storage";
import { createIndexedDbStorage } from "@app/platform/storage/indexed-db";
import { createPrivateFolder } from "@app/platform/storage/private-folder";
import { windowPort } from "@app/platform/window";
import { createWebWindow } from "@app/platform/window/web";
import { createWebKeys } from "@app/platform/keys/web";
import { keysPort } from "@app/platform/keys";
import { MODULES } from "../../../../app/src/modules.ts";
import {
  followInstall,
  openScreen,
  type ScreenName,
} from "../../../../app/src/shell/layers/index.ts";
import { startRegistry } from "../../../../app/src/shell/registry/index.ts";
import { showApp } from "../../../../app/src/show-app.tsx";
import { passFirstRun } from "../../support/pass-first-run.ts";
import { type CoverSize, drawCover } from "./made-up-covers.ts";

const storage = createIndexedDbStorage();
const storedFiles = createPrivateFolder();

/** While a spec holds the import, the file that is under way does not get into the folder. */
let mayKeep = Promise.resolve();
let releaseImport = (): void => undefined;
/** How many files wait for that. */
let waiting = 0;

/** Stands for the reading screen, which sends these two. */
const madeUpReader = defineModule({
  id: "shell.made-up-reader",
  wave: 1,
  what: "Made up for a test",
  needs: [],
  switchedOff: "never",
  emits: ["position.changed", "book.finished"],
  hears: {},
});

const registry = startRegistry({
  modules: [...MODULES, madeUpReader],
  bodies: [
    filesPort.bind(createWebFiles()),
    mediaPort.bind(createWebMedia()),
    identityPort.bind(createWebIdentity(GOOGLE_APP)),
    netPort.bind(createWebNet()),
    reminderPort.bind(createNoReminder()),
    voicePort.bind(createWebVoice()),
    storagePort.bind(storage),
    storedFilesPort.bind({
      ...storedFiles,
      keep: async (file) => {
        waiting += 1;
        await mayKeep;
        waiting -= 1;
        return storedFiles.keep(file);
      },
    }),
    keysPort.bind(createWebKeys()),
    windowPort.bind(createWebWindow()),
  ],
  dormant: new Set(),
  hasPro: true,
  personalOff: new Set(),
  savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
});
const reader = registry.contextOf(madeUpReader.id);

/** A book as a spec describes it. What is missing is as in a book that has just been added. */
interface BookToPut extends Partial<Pick<Book, "authors" | "language" | "addedAt" | "isFinished">> {
  readonly id: string;
  readonly title: string;
  /** The cover is drawn with this number on it. */
  readonly cover?: CoverSize & {
    readonly number: number;
    /** `true`: the file says that it is a picture, and it is none. */
    readonly isDamaged?: boolean;
  };
  /** How far it is read, from 0 to 1, and when. */
  readonly place?: { readonly progress: number; readonly movedAt: number };
  /** `false`: nobody has counted its text yet. */
  readonly isCounted?: boolean;
  /** `true`: a recording and not a text. */
  readonly isAudio?: boolean;
}

/** How long every counted book is. */
const LENGTH = { characters: 1000, words: 200 };

const locatorAt = (progress: number): Locator => ({
  chapter: 0,
  charactersBefore: Math.round(progress * LENGTH.characters),
  countingRule: 1,
  around: { before: "", after: "" },
  progress,
});

async function keepCover({ cover }: BookToPut): Promise<Edition["cover"]> {
  if (cover === undefined) return undefined;
  const picture = cover.isDamaged ? new Blob(["No picture"]) : await drawCover(cover.number, cover);
  const kept = await storedFiles.keep(fileOfBlob(picture));
  return { fingerprint: valueOf(kept).fingerprint, mediaType: "image/jpeg" };
}

async function putBook(book: BookToPut): Promise<void> {
  const { id, title, authors = [], language, addedAt = 0, isFinished = false, place } = book;
  const cover = await keepCover(book);
  const outline = { countingRule: 1, chapters: [LENGTH], contents: [] };
  const hasOutline = book.isCounted !== false && !book.isAudio;
  valueOf(
    await storage.change(BOOK, id, () => ({
      title,
      authors,
      language,
      addedAt,
      isOnShelf: true,
      isFinished,
    })),
  );
  valueOf(
    await storage.change(EDITION, id, () => ({
      bookId: id,
      medium: book.isAudio ? ("audio" as const) : ("text" as const),
      format: book.isAudio ? "mp3" : "epub",
      cover,
      outline: hasOutline ? outline : undefined,
    })),
  );
  if (place === undefined) return;
  const { progress, movedAt } = place;
  valueOf(await storage.change(PLACE, id, () => ({ locator: locatorAt(progress), movedAt })));
}

const shelfPage = {
  /** Opens a sheet of a book, as a button of the shelf does. */
  openSheet: (name: ScreenName, bookId: string): void => {
    openScreen(name, { bookId });
  },
  /** Lays books into the storage, as if they had been added before the next start. */
  put: async (books: readonly BookToPut[]): Promise<void> => {
    for (const book of books) await putBook(book);
  },
  /** Makes a shelf of the reader, as if it had been there before the next start. */
  putOwnShelf: async (id: string, name: string, books: readonly string[]): Promise<void> => {
    valueOf(await storage.change(OWN_SHELF, id, () => ({ name, madeAt: 1, books })));
  },
  /** Lets the import go no further than the file that is under way, until `releaseImport`. */
  holdImport: (): void => {
    mayKeep = new Promise((resolve) => {
      releaseImport = resolve;
    });
  },
  releaseImport: (): void => {
    releaseImport();
  },
  /** Lets the file through that is under way, and holds the next one. */
  letOneThrough: (): void => {
    releaseImport();
    shelfPage.holdImport();
  },
  /** Whether a file has come as far as the hold. */
  isHeld: (): boolean => waiting > 0,
  /** Reads on in a book. */
  read: async (id: string, progress: number): Promise<void> => {
    const locator = locatorAt(progress);
    valueOf(await storage.change(PLACE, id, () => ({ locator, movedAt: Date.now() })));
    reader.send("position.changed", { editionId: id });
  },
  /** Reads a book to its end. */
  finish: (id: string): void => {
    reader.send("book.finished", { bookId: id });
  },
};

declare global {
  interface Window {
    /** What a spec may call inside the browser. */
    shelfPage: typeof shelfPage;
  }
}

window.shelfPage = shelfPage;
await passFirstRun(storage);
followInstall(() => false);
await showApp({ registry, failures: [] });
