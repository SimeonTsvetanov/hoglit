// One window of the app over a device in memory with one book on it, an engine that opens that book, pages that are only
// numbers, and the recorder. For tests only.
import {
  defineModule,
  type Failure,
  type Locator,
  type ModuleContext,
  type OpenPages,
  type Outline,
  type PageMark,
  type PagesOptions,
  type Publication,
  type Result,
  type TurnWay,
} from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { BOOK, EDITION } from "@app/core/library";
import { filesPort, platformFiles } from "@app/platform/files";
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
import { shellImport } from "../../../shell/import/index.ts";
import { shellRecorder, startRecorder } from "../../../shell/recorder/index.ts";
import { shellRegistry, startRegistry } from "../../../shell/registry/index.ts";
import { featureReader } from "../module.ts";

/** The last page of the book. The first is page 0. */
export const LAST_PAGE = 9;

/** Returns the entries of a contents that name these places in the first file. */
export const entriesAt = (...places: readonly number[]): Outline["contents"] =>
  places.map((charactersBefore) => ({
    title: `From ${String(charactersBefore)}`,
    depth: 0,
    chapter: 0,
    charactersBefore,
  }));

/** The book has three chapters of 3, 3 and 4 pages, all in one file. Each page has 200 words: nobody reads one in less than 12 seconds. */
export const OUTLINE: Outline = {
  countingRule: 1,
  chapters: [{ characters: 1_000, words: 2_000 }],
  contents: entriesAt(0, 300, 600),
};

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
  let marks: readonly PageMark[] = [];
  let onSelect: PagesOptions<HTMLElement>["onSelect"];
  const answer = <Value>(value: Value): Promise<Result<Value>> => {
    const isFailing = pages.failNext;
    pages.failNext = false;
    return Promise.resolve(
      isFailing ? { ok: false, error: { code: "READER_FILE_DAMAGED" } } : { ok: true, value },
    );
  };
  const pageNow = (): number => place.charactersBefore / 100;
  const shown = () => ({ place, isEnd: pageNow() === LAST_PAGE });
  const pages: MadeUpPages = {
    turns: [],
    failNext: false,
    breakNext: false,
    openPages: (options) => {
      onTap = options.onTap;
      onSelect = options.onSelect;
      place = options.place ?? place;
      return answer({
        shown,
        turn: async (way) => {
          pages.turns.push(way);
          if (pages.breakNext) throw MISTAKE;
          const page = pageNow();
          const turned = await answer(undefined);
          if (!turned.ok) return turned;
          place = pageStart(
            way === "forward" ? Math.min(LAST_PAGE, page + 1) : Math.max(0, page - 1),
          );
          return { ok: true, value: shown() };
        },
        goTo: (to) => {
          place = to;
          return answer(shown());
        },
        wear: () => Promise.resolve(),
        mark: (next) => (marks = next),
        seenMarks: () => marks.map(({ id }) => id),
        deselect: () => onSelect?.(undefined),
        readText: (chapter) =>
          Promise.resolve({
            ok: true,
            value: { text: `Chapter ${String(chapter)}`, lines: [0], language: "en" },
          }),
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
  /** What was counted of the book: {@link OUTLINE}, or `"nothing"`. */
  readonly outline?: Outline | "nothing";
}

/** The book of these tests, as the shelf calls it. */
export const TITLE = "Walden";

/** Puts the file of a book and its records on the device, unless they are there. Returns its id. */
async function layBook(
  storage: StoragePort,
  files: StoredFilesPort,
  outline: Outline | "nothing",
): Promise<string> {
  const { fingerprint } = valueOf(await files.keep(fileOfBlob(new Blob(["a book"]))));
  valueOf(
    await storage.change(BOOK, fingerprint, (known) => ({
      title: TITLE,
      authors: [],
      addedAt: 1,
      isOnShelf: true,
      isFinished: known?.isFinished ?? false,
    })),
  );
  valueOf(
    await storage.change(EDITION, fingerprint, () => ({
      bookId: fingerprint,
      medium: "text" as const,
      format: "made-up",
      outline: outline === "nothing" ? undefined : outline,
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
      knows: () => Promise.resolve(() => true),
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
  /** What the recorder told the reader. */
  readonly told: readonly Failure[];
  /** How many times the engine was told to close a book. */
  readonly closedFiles: () => number;
}

/** Starts a window with a book in its storage. */
export async function startWindow({
  cells = new Map(),
  disturb = () => ({}),
  isEngineOff = false,
  outline = OUTLINE,
}: WindowOptions = {}): Promise<MadeUpWindow> {
  const storage = createMemoryStorage({ cells });
  const files = createMemoryFiles();
  const bookId = await layBook(storage, files, outline);
  let closed = 0;
  const engine = createEngine(() => {
    closed += 1;
  });
  const registry = startRegistry({
    modules: [
      platformFiles,
      platformStorage,
      shellEvents,
      shellRegistry,
      shellImport, // only because the recorder needs it
      shellRecorder,
      engine,
      { ...featureReader, needs: ["platform.storage", "shell.recorder", "shell.registry"] },
    ],
    bodies: [
      filesPort.bind({
        pick: () => Promise.resolve([]),
        receiveWith: () => () => undefined,
        handOver: () => undefined,
        save: () => Promise.resolve({ ok: true, value: true }),
      }),
      storagePort.bind({ ...storage, ...disturb(storage) }),
      storedFilesPort.bind(files),
    ],
    dormant: new Set(isEngineOff ? [engine.id] : []),
    hasPro: false,
    personalOff: new Set(),
    savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
  });
  const told: Failure[] = [];
  await startRecorder(registry.contextOf(shellRecorder.id), {
    appVersion: "0.1.0",
    now: () => ({ at: Date.now(), timeZone: "Europe/Sofia", utcOffsetMinutes: 120 }),
    tellReader: (failure) => {
      told.push(failure);
    },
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
  return { bookId, cells, context, files, sent, storage, told, closedFiles: () => closed };
}
