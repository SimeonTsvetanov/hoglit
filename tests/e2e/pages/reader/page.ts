// The app with every module awake and the prepared book on its shelf. Its records lie in the real database, because what a page
// can still write while it is being left, only the browser shows. The file of the book lies in memory and comes anew with each
// load: the spec gives it, as `BOOK_FILE`. `?off=<module id>`, also several times, turns a module off,
// `?first` lets the bands show that explain where to tap.
import "../../../../app/src/app.css";
import { defineModule } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { BOOK, OWN_FONT, READING_SETTINGS, READING_VOICE } from "@app/core/library";
import { PLACE } from "@app/core/locator";
import { FACT, OPEN_SESSION, SESSION } from "@app/core/sessions";
import { filesPort } from "@app/platform/files";
import { createWebFiles } from "@app/platform/files/web";
import { mediaPort } from "@app/platform/media";
import { createWebMedia } from "@app/platform/media/web";
import { voicePort } from "@app/platform/voice";
import { fileOfBlob, storagePort, storedFilesPort } from "@app/platform/storage";
import { createIndexedDbStorage } from "@app/platform/storage/indexed-db";
import { createMemoryFiles } from "@app/platform/storage/memory-files";
import { windowPort } from "@app/platform/window";
import { createWebWindow } from "@app/platform/window/web";
import { createWebKeys } from "@app/platform/keys/web";
import { keysPort } from "@app/platform/keys";
import { reminderPort } from "@app/platform/reminder";
import { createNoReminder } from "@app/platform/reminder/web";
import { createMadeUpKeys } from "../../../../packages/platform/src/keys/test/made-up-keys.ts";
import type { ChapterLoadEvent } from "../../../../packages/engines/src/vendor/foliate-js/paginator.js";
import { UNSHOWN_BOOK } from "../../../../app/src/features/reader/index.ts";
import { MODULES } from "../../../../app/src/modules.ts";
import { importBooks } from "../../../../app/src/shell/import/index.ts";
import {
  listScreens,
  openScreen,
  type ScreenName,
} from "../../../../app/src/shell/layers/index.ts";
import { startRegistry } from "../../../../app/src/shell/registry/index.ts";
import { showApp } from "../../../../app/src/show-app.tsx";
import { passFirstRun, passTapHint } from "../../support/pass-first-run.ts";
import { findHandles, findMarked, readMarked } from "../book-pages/marked-words.ts";
import { listShownPlaces, listShownWords } from "../book-pages/shown-words.ts";
import { BOOK_FILE } from "./book-file.ts";
import { createMadeUpVoice } from "../../support/made-up-voice.ts";

const voice = createMadeUpVoice();
/** The volume keys of a phone: no browser has them. */
const volumeKeys = createMadeUpKeys();
const storage = createIndexedDbStorage();
const files = createMemoryFiles();
const asked = new URLSearchParams(location.search);
const off = new Set(asked.getAll("off"));

/** While a spec says so, no place and no choice for the pages can be written, as on a full disk. */
let isFull = false;
const FILLING: ReadonlySet<string> = new Set([PLACE.name, READING_SETTINGS.name]);

/** While a spec holds the book, its file cannot be opened, as on a slow disk. */
let mayOpen = Promise.resolve();
let releaseBook = (): void => undefined;

/** The real one: a clock that is set again replaces the one before, and does not wrap it. */
const DeviceDate = Date;

/** How often a chapter was finished since the page was loaded. Nothing keeps that, so somebody has to hear it. */
let endedChapters = 0;
const listener = defineModule({
  id: "shell.made-up-listener",
  wave: 1,
  what: "Made up for a test",
  needs: [],
  switchedOff: "never",
  emits: [],
  hears: { "chapter.ended": () => Promise.resolve(() => void (endedChapters += 1)) },
});

const registry = startRegistry({
  modules: [...MODULES, listener],
  bodies: [
    filesPort.bind(createWebFiles()),
    mediaPort.bind(createWebMedia()),
    voicePort.bind(voice.port),
    storagePort.bind({
      ...storage,
      change: (kind, id, next) =>
        isFull && FILLING.has(kind.name)
          ? Promise.resolve({ ok: false, error: { code: "STORAGE_FULL" } })
          : storage.change(kind, id, next),
    }),
    storedFilesPort.bind({
      ...files,
      open: async (fingerprint) => {
        await mayOpen;
        return files.open(fingerprint);
      },
    }),
    keysPort.bind({ ...createWebKeys(), volume: volumeKeys.body }),
    reminderPort.bind(createNoReminder()),
    windowPort.bind(createWebWindow()),
  ],
  dormant: new Set(MODULES.map(({ id }) => id).filter((id) => off.has(id))),
  hasPro: true,
  personalOff: new Set(),
  savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
});

/** The page in the frame. The engine keeps it to itself; its event comes past here on its way down. */
let frame: Document | undefined;
/** For each click, whether the very next frame showed other words. */
const turnedInNextFrame: boolean[] = [];

/** Looks whether the frame after a tap shows other words. */
function watchNextFrame(): void {
  const before = shownWords();
  requestAnimationFrame(() => {
    turnedInNextFrame.push(shownWords() !== before);
  });
}

// A tap on the margin beside the text is heard here, one on the text only inside the frame.
document.addEventListener("click", watchNextFrame, true);
document.addEventListener(
  "load",
  (event) => {
    if (!(event instanceof CustomEvent)) return;
    const { doc } = (event as ChapterLoadEvent).detail; // because only the pages of a book send such an event
    frame = doc;
    doc.addEventListener("click", watchNextFrame, true);
  },
  true,
);

/** Returns the words of the book that can be read now. */
function shownWords(): string {
  return frame === undefined ? "" : listShownWords(frame).join(" ");
}

/** Lays the file on the disk of this window: that one is empty after every reload. */
async function layBook(): Promise<string> {
  const file = await (await fetch(BOOK_FILE)).blob();
  return valueOf(await files.keep(fileOfBlob(file))).fingerprint;
}

const bookId = await layBook();

const readerPage = {
  shownWords,
  /** Returns where each word of the page stands: nothing that comes over the page may move one. */
  shownPlaces: () => (frame === undefined ? [] : listShownPlaces(frame)),
  /** Returns the words that lie on a colour, on every page of the chapter. */
  markedWords: () => (frame === undefined ? "" : readMarked(frame)),
  /** Returns the middle of the first of them in the window. */
  handles: () => (frame === undefined ? {} : findHandles(frame)),
  markedPoint: () => (frame === undefined ? undefined : findMarked(frame)),
  /** Returns how far beside its place the page is seen now, in pixels: a finger drags it, or it slides in. */
  pageShift: () => {
    const strip = frame?.defaultView?.frameElement?.parentElement;
    return strip == null ? 0 : new DOMMatrix(getComputedStyle(strip).transform).m41;
  },
  /** Tells whether this build has a screen. */
  hasScreen: (name: ScreenName) => listScreens(MODULES).includes(name),
  /** Returns what a screen reader says when it comes to the page in the frame. */
  frameName: () => frame?.defaultView?.frameElement?.ariaLabel,
  /** Opens the sheet "Text" over the book, as the button in the bars does. */
  openText: (): void => {
    openScreen("sheet.text", { bookId });
  },
  /** Returns how the page in the frame looks: its paper, the size of its letters, the width of its text, its font, and whether words are divided. */
  pageLook: () => {
    if (frame === undefined) throw new Error("No book is open.");
    return {
      paper: getComputedStyle(frame.documentElement).backgroundColor,
      size: Number.parseFloat(getComputedStyle(frame.documentElement).fontSize),
      width: Math.round(frame.body.getClientRects()[0]?.width ?? 0),
      font: getComputedStyle(frame.body).fontFamily,
      hyphens: getComputedStyle(frame.body).hyphens,
      /** The fonts of ours that have arrived in the frame. */
      fonts: [...new Set([...frame.fonts].map(({ family }) => family.replaceAll('"', "")))],
    };
  },
  /** Counts what is left of the reader's own fonts: their records, and the files that are not the book or its cover. */
  countFonts: async () => {
    const records = valueOf(await storage.list(OWN_FONT)).records.length;
    const first = valueOf(await Promise.all([files.list()]).then(([list]) => list));
    return records + first.filter(({ bytes }) => bytes < 10_000).length;
  },
  /** Presses a volume key. Forward is "down". */
  pressVolume: volumeKeys.press,
  /** The device that reads aloud. */
  voice: voice.controls,
  turnedInNextFrame,
  /** Returns the kept place, or `undefined` while none is kept. */
  keptPlace: async () => valueOf(await storage.read(PLACE, bookId))?.locator,
  /**
   * Lets the clock of this window stand at a moment; everything else goes on. `page.clock` cannot: it runs a script in every
   * frame, and that of a book refuses all scripts.
   */
  setClock: (now: number): void => {
    globalThis.Date = new Proxy(DeviceDate, {
      construct: (target, given) =>
        Reflect.construct(target, given.length === 0 ? [now] : given) as Date,
      get: (target, key) => (key === "now" ? () => now : (Reflect.get(target, key) as unknown)),
    });
  },
  /** Returns what is known of the reading so far. */
  heard: async () => ({
    endedChapters,
    finished: valueOf(await storage.list(FACT)).records.filter(
      ({ what }) => what === "book.finished",
    ).length,
    sessions: valueOf(await storage.list(SESSION)).records,
    openSessions: valueOf(await storage.list(OPEN_SESSION)).records,
  }),
  /** Returns the voice and the speed that the storage has for a language. */
  keptVoice: async (language: string) => {
    const { voiceId, speed } = valueOf(await storage.read(READING_VOICE, language)) ?? {};
    return { voiceId, speed };
  },
  fillDisk: (): void => {
    isFull = true;
  },
  freeDisk: (): void => {
    isFull = false;
  },
  holdBook: (): void => {
    mayOpen = new Promise((resolve) => {
      releaseBook = resolve;
    });
  },
  releaseBook: (): void => {
    releaseBook();
  },
  loseFile: async (): Promise<void> => {
    valueOf(await files.remove(bookId));
  },
  findFile: layBook,
  /** Leaves what an app leaves that ended while it was opening the book. */
  leaveMark: async (): Promise<void> => {
    valueOf(await storage.change(UNSHOWN_BOOK, "left-behind", () => ({ bookId })));
  },
  /** Tells whether a book is being opened that has shown no page yet. */
  isMarked: async () => valueOf(await storage.list(UNSHOWN_BOOK)).records.length > 0,
};

declare global {
  interface Window {
    /** What a spec may call inside the browser. */
    readerPage: typeof readerPage;
  }
}

window.readerPage = readerPage;
await passFirstRun(storage);
if (!asked.has("first")) await passTapHint(storage);
await showApp({ registry, failures: [] });
// After the start of the app: what counts the reading hears of a new book only from then on.
if (valueOf(await storage.read(BOOK, bookId)) === undefined) {
  const file = valueOf(await files.open(bookId));
  if (file === undefined) throw new Error("The book is not there. See layBook.");
  await importBooks(registry.contextOf("shell.import"), [{ ...file, name: "book.epub" }]);
}
