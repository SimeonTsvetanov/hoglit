// What goes and what stays when a reader takes a book off the shelf, and when anything is written at all. The reasons:
// docs/adr/001-what-a-reader-keeps.md, "What stays when something is deleted". The note with "Undo":
// tests/e2e/pages/shelf/removing.spec.ts.
import { type Edition, INTERNAL_ID } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { BOOK, EDITION, FILE } from "@app/core/library";
import { PLACE } from "@app/core/locator";
import { FACT } from "@app/core/sessions";
import { filesPort, platformFiles } from "@app/platform/files";
import { platformStorage, storagePort, storedFilesPort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { createMemoryDisk, createMemoryFiles } from "@app/platform/storage/memory-files";
import { expect, it, vi } from "vitest";
import { shellEvents } from "../../shell/events/index.ts";
import { shellImport } from "../../shell/import/index.ts";
import {
  openBook as recordReading,
  shellRecorder,
  startRecorder,
} from "../../shell/recorder/index.ts";
import { shellRegistry, startRegistry } from "../../shell/registry/index.ts";
import { featureLibrary } from "./module.ts";
import { endRemoval, startRemoval, undoRemoval } from "./removal.ts";
import { takeOffShelf } from "./take-off-shelf.ts";

/** The book on the shelf: a text, which has its id, with a cover, and a recording. */
const ALICE = "a".repeat(64);
const RECORDING = "b".repeat(64);
const COVER = "c".repeat(64);
/** A second book with the same cover. */
const OTHER = "d".repeat(64);

const PLACE_IN_BOOK = {
  chapter: 0,
  charactersBefore: 40,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: 0.4,
};

type Cells = Map<string, string>;
type Fields = Readonly<Record<string, unknown>>;

const read = (cells: Cells, kind: string, id: string): Fields =>
  JSON.parse(cells.get(`${INTERNAL_ID}:${kind}:${id}`) ?? "{}") as Fields;

const hasKind = (cells: Cells, kind: string): boolean =>
  [...cells.keys()].some((key) => key.startsWith(`${INTERNAL_ID}:${kind}:`));

/** Lists the keys whose text is new, changed or gone. */
const changedKeys = (before: Cells, after: Cells): readonly string[] =>
  [...new Set([...before.keys(), ...after.keys()])]
    .filter((key) => before.get(key) !== after.get(key))
    .map((key) => key.slice(`${INTERNAL_ID}:`.length));

/** Writes a book with everything that is known of it. */
async function putBook(cells: Cells, id: string): Promise<void> {
  const storage = createMemoryStorage({ cells });
  const book = { title: id, authors: ["A"], addedAt: 1, isOnShelf: true, isFinished: false };
  const edition: Edition = {
    bookId: id,
    medium: "text",
    format: "epub",
    cover: { fingerprint: COVER, mediaType: "image/jpeg" },
    outline: { countingRule: 1, chapters: [{ characters: 100, words: 20 }], contents: [] },
  };
  valueOf(await storage.change(BOOK, id, () => book));
  valueOf(await storage.change(EDITION, id, () => edition));
  valueOf(await storage.change(FILE, id, () => ({ bytes: 64 })));
  valueOf(await storage.change(PLACE, id, () => ({ locator: PLACE_IN_BOOK, movedAt: 5 })));
}

/** Starts an app that has the books, and whoever counts the reading. Nothing is drawn. */
async function start({ hasOther = false } = {}) {
  const cells: Cells = new Map();
  const disk = createMemoryDisk();
  const storage = createMemoryStorage({ cells });
  const books = hasOther ? [ALICE, OTHER] : [ALICE];
  for (const id of books) await putBook(cells, id);
  const recording: Edition = { bookId: ALICE, medium: "audio", format: "m4b" };
  valueOf(await storage.change(EDITION, RECORDING, () => recording));
  valueOf(await storage.change(FILE, RECORDING, () => ({ bytes: 64 })));
  for (const id of [...books, RECORDING, COVER]) {
    disk.files.set(`${INTERNAL_ID}/files/${id}`, new Blob([id]));
  }
  const needs = ["platform.storage", "shell.import", "shell.recorder"] as const;
  const registry = startRegistry({
    modules: [
      platformFiles,
      platformStorage,
      shellEvents,
      shellImport,
      shellRecorder,
      shellRegistry,
      { ...featureLibrary, needs, hears: {} },
    ],
    bodies: [
      filesPort.bind({
        pick: () => Promise.resolve([]),
        receiveWith: () => () => undefined,
        handOver: () => undefined,
        save: () => Promise.resolve({ ok: true, value: true }),
      }),
      storagePort.bind(storage),
      storedFilesPort.bind(createMemoryFiles({ disk })),
    ],
    dormant: new Set(),
    hasPro: false,
    personalOff: new Set(),
    savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
  });
  const recorder = registry.contextOf("shell.recorder");
  await startRecorder(recorder, { appVersion: "1", tellReader: () => undefined });
  const session = recordReading(recorder, { editionId: ALICE, from: PLACE_IN_BOOK });
  await vi.waitFor(() => {
    expect(hasKind(cells, "openSession")).toBe(true);
  });
  return {
    cells,
    session,
    library: registry.contextOf("feature.library"),
    fingerprints: () => [...disk.files.keys()].map((path) => path.split("/").at(-1)),
  };
}

/** The same after the book was closed. */
async function startClosed(options?: Parameters<typeof start>[0]) {
  const started = await start(options);
  await started.session.close();
  return { ...started, before: new Map(started.cells) };
}

it("the files and the cover go, one fact comes, and everything that was read stays", async () => {
  const { cells, before, library, fingerprints } = await startClosed();
  expect(await takeOffShelf(library, ALICE)).toEqual({ ok: true, value: undefined });
  await vi.waitFor(() => {
    expect(cells.size).toBe(before.size - 1); // two records of files less, one fact more
  });
  expect(fingerprints()).toEqual([]);

  const changed = changedKeys(before, cells);
  const fact = changed.find((key) => key.startsWith("fact:")) ?? "";
  expect(read(cells, FACT.name, fact.slice("fact:".length))).toMatchObject({
    what: "book.removed",
    details: { bookId: ALICE },
  });
  expect(new Set(changed)).toEqual(
    new Set([fact, `book:${ALICE}`, `edition:${ALICE}`, `file:${ALICE}`, `file:${RECORDING}`]),
  );
  expect(read(cells, "book", ALICE)).toEqual({ ...read(before, "book", ALICE), isOnShelf: false });
  const { cover, ...edition } = read(before, "edition", ALICE);
  expect(cover).toMatchObject({ fingerprint: COVER });
  expect(read(cells, "edition", ALICE)).toEqual(edition);

  // A second time, as from another window: no second fact.
  const after = new Map(cells);
  await takeOffShelf(library, ALICE);
  expect(changedKeys(after, cells)).toEqual([]);
});

it("a cover that another book has as well stays", async () => {
  const { library, fingerprints } = await startClosed({ hasOther: true });
  await takeOffShelf(library, ALICE);
  expect(fingerprints().sort()).toEqual([OTHER, COVER].sort());
});

it("a book that is open somewhere stays whole, until it is closed", async () => {
  const { cells, library, session, fingerprints } = await start();
  const refused = { ok: false, error: { code: "BOOK_STILL_OPEN" } };
  expect(await takeOffShelf(library, ALICE)).toEqual(refused);
  expect(read(cells, "book", ALICE)).toMatchObject({ isOnShelf: true });
  expect(fingerprints()).toHaveLength(3);
  await session.close();
  expect(await takeOffShelf(library, ALICE)).toMatchObject({ ok: true });
});

it("nothing is written before the time of Undo is over, nor after Undo; the next removal ends it", async () => {
  const { cells, before, library } = await startClosed({ hasOther: true });
  await startRemoval(library, { bookId: ALICE, title: "Alice" });
  expect(changedKeys(before, cells)).toEqual([]);
  expect(undoRemoval()).toBe(ALICE);
  await endRemoval();
  expect(changedKeys(before, cells)).toEqual([]);

  await startRemoval(library, { bookId: ALICE, title: "Alice" });
  await startRemoval(library, { bookId: OTHER, title: "Other" });
  await vi.waitFor(() => {
    expect(read(cells, "book", ALICE)).toMatchObject({ isOnShelf: false });
  });
  expect(read(cells, "book", OTHER)).toMatchObject({ isOnShelf: true });
  expect(undoRemoval()).toBe(OTHER);
});

it("of two books removed at once the first goes for good, and the second can come back", async () => {
  const { cells, library } = await startClosed({ hasOther: true });
  await Promise.all([
    startRemoval(library, { bookId: ALICE, title: "Alice" }),
    startRemoval(library, { bookId: OTHER, title: "Other" }),
  ]);
  await vi.waitFor(() => {
    expect(read(cells, "book", ALICE)).toMatchObject({ isOnShelf: false });
  });
  expect(undoRemoval()).toBe(OTHER);
});
