// The app with every module awake and the prepared book on its shelf. Its records lie in the real database, because what a page
// can still write while it is being left, only the browser shows. The file of the book lies in memory and comes anew with each
// load: the spec gives it, as `BOOK_FILE`. `?off=<module id>` turns a module off.
import "../../../../app/src/app.css";
import { valueOf } from "@app/core/contracts/kit";
import { BOOK } from "@app/core/library";
import { PLACE } from "@app/core/locator";
import { filesPort } from "@app/platform/files";
import { createWebFiles } from "@app/platform/files/web";
import { fileOfBlob, storagePort, storedFilesPort } from "@app/platform/storage";
import { createIndexedDbStorage } from "@app/platform/storage/indexed-db";
import { createMemoryFiles } from "@app/platform/storage/memory-files";
import { windowPort } from "@app/platform/window";
import { createWebWindow } from "@app/platform/window/web";
import type { ChapterLoadEvent } from "../../../../packages/engines/src/vendor/foliate-js/paginator.js";
import { UNSHOWN_BOOK } from "../../../../app/src/features/reader/index.ts";
import { MODULES } from "../../../../app/src/modules.ts";
import { importBooks } from "../../../../app/src/shell/import/index.ts";
import { startRegistry } from "../../../../app/src/shell/registry/index.ts";
import { showApp } from "../../../../app/src/show-app.tsx";
import { passFirstRun } from "../../support/pass-first-run.ts";
import { listShownWords } from "../book-pages/shown-words.ts";
import { BOOK_FILE } from "./book-file.ts";

const storage = createIndexedDbStorage();
const files = createMemoryFiles();
const off = new URLSearchParams(location.search).get("off");

/** While a spec says so, no place can be written, as on a full disk. */
let isFull = false;

/** While a spec holds the book, its file cannot be opened, as on a slow disk. */
let mayOpen = Promise.resolve();
let releaseBook = (): void => undefined;

const registry = startRegistry({
  modules: MODULES,
  bodies: [
    filesPort.bind(createWebFiles()),
    storagePort.bind({
      ...storage,
      change: (kind, id, next) =>
        isFull && kind.name === PLACE.name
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
    windowPort.bind(createWebWindow()),
  ],
  dormant: new Set(MODULES.map(({ id }) => id).filter((id) => id === off)),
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
  /** Returns what a screen reader says when it comes to the page in the frame. */
  frameName: () => frame?.defaultView?.frameElement?.ariaLabel,
  turnedInNextFrame,
  /** Returns the kept place, or `undefined` while none is kept. */
  keptPlace: async () => valueOf(await storage.read(PLACE, bookId))?.locator,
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
await showApp({ registry, failures: [] });
// After the start of the app: what counts the reading hears of a new book only from then on.
if (valueOf(await storage.read(BOOK, bookId)) === undefined) {
  const file = valueOf(await files.open(bookId));
  if (file === undefined) throw new Error("The book is not there. See layBook.");
  await importBooks(registry.contextOf("shell.import"), [{ ...file, name: "book.epub" }]);
}
