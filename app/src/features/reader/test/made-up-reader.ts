// One window of the app over a device in memory with one book on it, an engine that opens that book, and pages that are only
// numbers. For tests only.
import {
  defineModule,
  type Locator,
  type ModuleContext,
  type OpenPages,
  type PagesOptions,
  type Publication,
  type Result,
  type TurnWay,
} from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { BOOK, EDITION } from "@app/core/library";
import {
  fileOfBlob,
  platformStorage,
  type StoragePort,
  storagePort,
  type StoredFilesPort,
  storedFilesPort,
} from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { createMemoryFiles } from "@app/platform/storage/memory-files";
import { shellEvents } from "../../../shell/events/index.ts";
import { shellRegistry, startRegistry } from "../../../shell/registry/index.ts";
import { featureReader } from "../module.ts";

/** Returns the beginning of a page: each has 100 characters. */
export const pageStart = (page: number): Locator => ({
  chapter: 0,
  charactersBefore: 100 * page,
  countingRule: 1,
  around: { before: "", after: `page ${String(page)}` },
  progress: page / 10,
});

/** What a method rejects with when the mistake is ours. */
export const MISTAKE = new Error("on purpose");

/** Pages without a window. `openPages` stands in the place of the renderer. */
export interface MadeUpPages {
  readonly openPages: (options: PagesOptions<HTMLElement>) => Promise<Result<OpenPages>>;
  /** Taps the page that is shown, as the renderer tells it. */
  readonly tap: (across: number) => void;
  /** The turns that were asked for. */
  readonly turns: TurnWay[];
  /** Answers the next opening or turn with this failure. */
  failNext: boolean;
  /** Lets the next turn reject, as after a mistake of ours. */
  breakNext: boolean;
  readonly isClosed: () => boolean;
}

/**
 * Makes pages that begin at the place they are given.
 *
 * @param onClose - Called when they are closed.
 */
export function createPages(onClose = (): void => undefined): MadeUpPages {
  let onTap: PagesOptions<HTMLElement>["onTap"] | undefined;
  let place = pageStart(0);
  let isClosed = false;
  const answer = <Value>(value: Value): Promise<Result<Value>> => {
    const isFailing = pages.failNext;
    pages.failNext = false;
    return Promise.resolve(
      isFailing ? { ok: false, error: { code: "READER_FILE_DAMAGED" } } : { ok: true, value },
    );
  };
  const shown = () => ({ place, isEnd: false });
  const pages: MadeUpPages = {
    turns: [],
    failNext: false,
    breakNext: false,
    openPages: (options) => {
      onTap = options.onTap;
      place = options.place ?? place;
      return answer({
        shown,
        turn: async (way) => {
          pages.turns.push(way);
          if (pages.breakNext) throw MISTAKE;
          const page = place.charactersBefore / 100;
          const turned = await answer(undefined);
          if (!turned.ok) return turned;
          place = pageStart(way === "forward" ? page + 1 : Math.max(0, page - 1));
          return { ok: true, value: shown() };
        },
        goTo: () => answer(shown()),
        wear: () => Promise.resolve(),
        close: () => {
          isClosed = true;
          onClose();
        },
      });
    },
    tap: (across) => onTap?.(across),
    isClosed: () => isClosed,
  };
  return pages;
}

/** What a test can change about the window. */
interface WindowOptions {
  /** What was stored before, by another window of the same device. */
  readonly cells?: Map<string, string>;
  /** Changes what the module finds of the storage, such as a method that refuses. */
  readonly disturb?: (storage: StoragePort) => Partial<StoragePort>;
  readonly isEngineOff?: boolean;
}

/** The book of these tests, as the shelf calls it. */
export const TITLE = "Walden";

/** Puts the file of a book and its records on the device. Returns its id. */
async function layBook(storage: StoragePort, files: StoredFilesPort): Promise<string> {
  const { fingerprint } = valueOf(await files.keep(fileOfBlob(new Blob(["a book"]))));
  valueOf(
    await storage.change(BOOK, fingerprint, () => ({
      title: TITLE,
      authors: [],
      addedAt: 1,
      isOnShelf: true,
      isFinished: false,
    })),
  );
  valueOf(
    await storage.change(EDITION, fingerprint, () => ({
      bookId: fingerprint,
      medium: "text" as const,
      format: "made-up",
    })),
  );
  return fingerprint;
}

/** Makes an engine that opens every file. */
const createEngine = (onClose: () => void) =>
  defineModule({
    id: "engine.made-up",
    wave: 1,
    what: "Made up for a test",
    needs: [],
    switchedOff: { by: ["release"], readerNotices: "Nothing opens" },
    emits: [],
    hears: {},
    publicWords: "none",
    opens: {
      knows: () => true,
      opener: () =>
        Promise.resolve({
          open: () =>
            // because the made-up pages read nothing of it
            Promise.resolve({ ok: true, value: { close: onClose } as unknown as Publication }),
        }),
    },
  });

/** One started window, as a test sees it. */
export interface MadeUpWindow {
  readonly bookId: string;
  /** What is stored, to start the next window with. */
  readonly cells: Map<string, string>;
  readonly context: ModuleContext;
  readonly files: StoredFilesPort;
  /** The events that were sent. */
  readonly sent: readonly { readonly name: string; readonly payload: unknown }[];
  readonly storage: StoragePort;
  /** How many times the engine was told to close a book. */
  readonly closedFiles: () => number;
}

/** Starts a window with a book in its storage. */
export async function startWindow({
  cells = new Map(),
  disturb = () => ({}),
  isEngineOff = false,
}: WindowOptions = {}): Promise<MadeUpWindow> {
  const storage = createMemoryStorage({ cells });
  const files = createMemoryFiles();
  const bookId = await layBook(storage, files);
  let closed = 0;
  const engine = createEngine(() => {
    closed += 1;
  });
  const registry = startRegistry({
    modules: [
      platformStorage,
      shellEvents,
      shellRegistry,
      engine,
      { ...featureReader, needs: ["platform.storage", "shell.registry"] },
    ],
    bodies: [storagePort.bind({ ...storage, ...disturb(storage) }), storedFilesPort.bind(files)],
    dormant: new Set(isEngineOff ? [engine.id] : []),
    hasPro: false,
    personalOff: new Set(),
    savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
  });
  const own = registry.contextOf(featureReader.id);
  const sent: { readonly name: string; readonly payload: unknown }[] = [];
  const context: ModuleContext = {
    ...own,
    send: (name, payload) => {
      sent.push({ name, payload });
      own.send(name, payload);
    },
  };
  return { bookId, cells, context, files, sent, storage, closedFiles: () => closed };
}
