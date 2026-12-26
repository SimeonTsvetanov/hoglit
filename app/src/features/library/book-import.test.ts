import type { ModuleContext } from "@app/core/contracts";
import type { GivenFile } from "@app/platform/files";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type ImportAnswer, importBooks, tellUnderWay } from "../../shell/import/index.ts";
import { type BookImport, createBookImport, type ImportView } from "./book-import.ts";

// The real one is tried beside its code and in tests/e2e/pages/shelf/. This one tells each file by its name.
vi.mock(import("../../shell/import/index.ts"), async (importOriginal) => ({
  ...(await importOriginal()),
  importBooks: vi.fn(),
  tellUnderWay: vi.fn(),
}));

const answerFor = ({ name }: GivenFile): ImportAnswer =>
  name.endsWith(".epub")
    ? { name, outcome: "added", bookId: name }
    : { name, outcome: "refused", error: { code: "FORMAT_UNKNOWN" } };

beforeEach(() => {
  vi.mocked(importBooks).mockImplementation(
    async (_context, files, { onProgress, onSettled, signal } = {}) => {
      const answers: ImportAnswer[] = [];
      for (const [index, file] of files.entries()) {
        if (signal?.aborted) break;
        onProgress?.({
          name: file.name,
          number: index + 1,
          count: files.length,
          part: index / files.length,
          book: undefined,
        });
        answers.push(await Promise.resolve(answerFor(file)));
        onSettled?.([file]);
      }
      return answers;
    },
  );
});

const unused = (): never => {
  throw new Error("The stand-in above needs nothing of the app.");
};
const CONTEXT: ModuleContext = {
  send: unused,
  bodyOf: unused,
  contextOf: unused,
  openerOf: unused,
};

function start(): { readonly bookImport: BookImport; readonly seen: readonly ImportView[] } {
  const bookImport = createBookImport(CONTEXT);
  const seen: ImportView[] = [];
  bookImport.subscribe(() => seen.push(bookImport.current()));
  return { bookImport, seen };
}

const [sea, land, sky, letter] = ["sea.epub", "land.epub", "sky.epub", "letter.txt"].map(
  (name): GivenFile => ({
    name,
    size: 1,
    read: () => Promise.reject(new Error("Nobody reads it.")),
  }),
) as [GivenFile, GivenFile, GivenFile, GivenFile]; // because `map` forgets how many there are
const picked = (...files: readonly GivenFile[]) => ({ files, refused: [] });

/** Every answer as "<name>: <outcome>". */
function answersOf(view: ImportView): readonly string[] {
  if (view.state !== "done") throw new Error(`The import is ${view.state} and has no answers.`);
  return view.answers.map(({ name, outcome }) => `${name}: ${outcome}`);
}

describe("the import of the shelf", () => {
  it("names each file on its way and gives each an answer", async () => {
    const { bookImport, seen } = start();
    await bookImport.add(picked(sea, letter, land));
    expect(seen.map((view) => view.state === "running" && view.progress?.name)).toEqual([
      undefined,
      "sea.epub",
      "letter.txt",
      "land.epub",
      false,
    ]);
    expect(answersOf(bookImport.current())).toEqual([
      "sea.epub: added",
      "letter.txt: refused",
      "land.epub: added",
    ]);
    expect(bookImport.current()).toMatchObject({ unanswered: 0 });
  });

  it("answers for what was dropped and is no file", async () => {
    const { bookImport } = start();
    const folder = { name: "Books", error: { code: "FOLDER_NOT_TAKEN" } } as const;
    await bookImport.add({ files: [sea], refused: [folder] });
    expect(answersOf(bookImport.current())).toEqual(["Books: refused", "sea.epub: added"]);
    expect(bookImport.current()).toMatchObject({ unanswered: 0 });
    await bookImport.add({ files: [], refused: [folder] });
    expect(answersOf(bookImport.current())).toEqual(["Books: refused"]);
  });

  it("waits with the answers until what came meanwhile has its own", async () => {
    const { bookImport, seen } = start();
    await Promise.all([bookImport.add(picked(sea, land)), bookImport.add(picked(sky))]);
    expect(answersOf(bookImport.current()).toSorted()).toEqual([
      "land.epub: added",
      "sea.epub: added",
      "sky.epub: added",
    ]);
    expect(seen.filter(({ state }) => state === "done")).toHaveLength(1);
  });

  it("tells the hedgehog where the books are, and whether anybody has asked for them", async () => {
    const { bookImport } = start();
    const told = vi.mocked(tellUnderWay);
    told.mockClear();
    await bookImport.add({ ...picked(sea), isUnasked: true });
    expect(told.mock.calls.map(([now]) => now)).toMatchObject([
      { state: "coming", progress: undefined, isUnasked: true },
      { state: "coming", progress: { name: "sea.epub" }, isUnasked: true },
      { state: "over", addedCount: 1 },
    ]);
    told.mockClear();
    await Promise.all([
      bookImport.add({ ...picked(sea), isUnasked: true }),
      bookImport.add(picked(land)),
    ]);
    expect(told).toHaveBeenCalledWith(expect.objectContaining({ isUnasked: false }));
    bookImport.close();
    expect(told).toHaveBeenLastCalledWith({ state: "none" });
  });

  it("stops after the file that is under way, and says how many had none", async () => {
    const { bookImport, seen } = start();
    bookImport.subscribe(() => {
      const view = bookImport.current();
      if (view.state === "running" && view.progress && !view.isStopping) bookImport.stop();
    });
    const settle = vi.fn();
    const done = vi.fn();
    await bookImport.add({ ...picked(sea, land, sky), settle, done });
    expect(settle.mock.calls).toEqual([[[sea]]]);
    expect(done).toHaveBeenCalledOnce();
    expect(seen).toContainEqual({
      state: "running",
      progress: { name: "sea.epub", number: 1, count: 3, part: 0, book: undefined },
      isStopping: true,
    });
    expect(answersOf(bookImport.current())).toEqual(["sea.epub: added"]);
    expect(bookImport.current()).toMatchObject({ unanswered: 2 });
  });

  it("goes on saying that it stops, also when one more file is told after Stop", async () => {
    vi.mocked(importBooks).mockImplementation((_context, [file], { onProgress } = {}) => {
      bookImport.stop();
      onProgress?.({ name: file?.name ?? "", number: 1, count: 1, part: 0, book: undefined });
      return Promise.resolve([]);
    });
    const { bookImport, seen } = start();
    await bookImport.add(picked(sea));
    expect(seen.at(-2)).toMatchObject({ progress: { name: "sea.epub" }, isStopping: true });
  });

  it("shows nothing when the reader closes the file window, nor after Close", async () => {
    const { bookImport, seen } = start();
    await bookImport.add(picked());
    expect(seen).toEqual([]);
    await bookImport.add(picked(sea));
    bookImport.close();
    expect(bookImport.current()).toEqual({ state: "none" });
  });

  it("cannot be closed while files are on their way", async () => {
    const { bookImport } = start();
    const adding = bookImport.add(picked(sea));
    bookImport.close();
    expect(bookImport.current()).toMatchObject({ state: "running" });
    await adding;
  });

  it("does not stay forever when the app makes a mistake", async () => {
    const written = vi.spyOn(console, "error").mockReturnValue();
    vi.mocked(importBooks).mockRejectedValue(new Error("A mistake of ours"));
    const { bookImport } = start();
    await bookImport.add(picked(sea, land));
    expect(bookImport.current()).toEqual({
      state: "done",
      answers: [],
      unanswered: 2,
      wasStopped: false,
    });
    expect(written).toHaveBeenCalledOnce();
    written.mockRestore();
  });
});
